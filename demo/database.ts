import sqlite3InitModule, {
	type Database as Raw,
	type Sqlite3Static
} from '@sqlite.org/sqlite-wasm';
import { touch } from './state.ts';

let sqlite: Sqlite3Static;
let current: Database | undefined;
let start: Uint8Array | null = null;

/** Has to be waited for before anything opens the database. `bytes` is one kept from before. */
export async function load(wasm: string, bytes: Uint8Array | null) {
	const init = sqlite3InitModule as (options: object) => Promise<Sqlite3Static>;
	sqlite ??= await init({ locateFile: () => wasm });
	start = bytes;
}
export const bytesOf = () => (current ? sqlite.capi.sqlite3_js_db_export(current.raw) : null);

type Value = string | number | null;
type Prepared = ReturnType<Raw['prepare']>;
const KEPT = 400;

class Statement {
	#db: Database;
	#sql: string;
	#pluck = false;
	constructor(db: Database, sql: string) {
		this.#db = db;
		this.#sql = sql;
	}
	pluck() {
		this.#pluck = true;
		return this;
	}
	/** Runs it to its end, or to the first row when it is enough. */
	#rows(given: unknown[], first: boolean): unknown[] {
		const { capi } = sqlite;
		const statement = this.#db.compiled(this.#sql);
		const rows: unknown[] = [];
		try {
			const count = statement.parameterCount;
			const flat = given.flat();
			let next = 0;
			const named = flat.find((value) => value !== null && typeof value === 'object') as
				Record<string, Value> | undefined;
			const values = flat.filter((value) => value !== named);
			for (let i = 1; i <= count; i++) {
				const name = capi.sqlite3_bind_parameter_name(statement, i);
				const value = name && !name.startsWith('?') ? named?.[name.slice(1)] : values[next++];
				if (value === undefined) throw new RangeError(`Missing value ${name || i}: ${this.#sql}`);
				statement.bind(i, value as Value);
			}
			while (statement.step()) {
				rows.push(this.#pluck ? statement.get(0) : statement.get({}));
				if (first) break;
			}
		} finally {
			statement.reset(true);
		}
		this.#db.wrote();
		return rows;
	}
	get = (...values: unknown[]) => this.#rows(values, true)[0];
	all = (...values: unknown[]) => this.#rows(values, false);
	run(...values: unknown[]) {
		const { raw } = this.#db;
		const before = raw.changes(true);
		this.#rows(values, false);
		return {
			// Like better-sqlite3: 0 when this one changed nothing.
			changes: raw.changes(true) === before ? 0 : raw.changes(),
			lastInsertRowid: Number(sqlite.capi.sqlite3_last_insert_rowid(raw))
		};
	}
}

/** What the app uses of better-sqlite3, over SQLite compiled for the browser. */
export default class Database {
	raw: Raw;
	open = true;
	#compiled = new Map<string, Prepared>();
	#depth = 0;
	#seen = 0;

	constructor() {
		const { capi, oo1, wasm } = sqlite;
		this.raw = new oo1.DB(':memory:');
		if (start) {
			const pointer = wasm.allocFromTypedArray(start);
			this.raw.checkRc(
				capi.sqlite3_deserialize(
					this.raw,
					'main',
					pointer,
					start.byteLength,
					start.byteLength,
					capi.SQLITE_DESERIALIZE_FREEONCLOSE | capi.SQLITE_DESERIALIZE_RESIZEABLE
				)
			);
			start = null;
		}
		// eslint-disable-next-line @typescript-eslint/no-this-alias -- the app opens only one
		current = this;
	}
	compiled(sql: string): Prepared {
		const known = this.#compiled.get(sql);
		if (known) return known;
		const statement = this.raw.prepare(sql);
		this.#compiled.set(sql, statement);
		if (this.#compiled.size > KEPT) {
			const [oldest, old] = this.#compiled.entries().next().value!;
			this.#compiled.delete(oldest);
			old.finalize();
		}
		return statement;
	}
	/** Asks to be stored when something changed. */
	wrote() {
		if (this.#depth) return;
		const total = this.raw.changes(true);
		if (total !== this.#seen) {
			this.#seen = total;
			touch();
		}
	}
	prepare(sql: string) {
		return new Statement(this, sql);
	}
	exec(sql: string) {
		this.raw.exec(sql);
		this.wrote();
		return this;
	}
	pragma(text: string, { simple = false } = {}) {
		const rows = this.raw.exec(`PRAGMA ${text}`, { rowMode: 'object', returnValue: 'resultRows' });
		return simple ? Object.values(rows[0] ?? {})[0] : rows;
	}
	function(
		name: string,
		{ deterministic }: { deterministic: boolean },
		run: (value: Value) => Value
	) {
		this.raw.createFunction(name, (_context: unknown, value: unknown) => run(value as Value), {
			arity: 1,
			deterministic
		});
	}
	transaction<A extends unknown[], R>(work: (...values: A) => R) {
		const as =
			(kind: string) =>
			(...values: A): R => {
				const inside = this.#depth > 0;
				const point = `s${this.#depth}`;
				this.raw.exec(inside ? `SAVEPOINT ${point}` : `BEGIN ${kind}`);
				this.#depth++;
				let result: R;
				try {
					result = work(...values);
				} catch (error) {
					this.#depth--;
					this.raw.exec(inside ? `ROLLBACK TO ${point}; RELEASE ${point}` : 'ROLLBACK');
					throw error;
				}
				this.#depth--;
				this.raw.exec(inside ? `RELEASE ${point}` : 'COMMIT');
				this.wrote();
				return result;
			};
		return Object.assign(as('DEFERRED'), { immediate: as('IMMEDIATE') });
	}
	close() {
		for (const statement of this.#compiled.values()) statement.finalize();
		this.raw.close();
		this.open = false;
		current = undefined;
	}
}
