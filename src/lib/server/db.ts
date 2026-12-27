import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { normalize } from './cities.ts';
import { MIGRATIONS } from './schema.ts';

export type Db = Database.Database;

export function openDb(file: string): Db {
	if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
	const db = new Database(file, { timeout: 5000 });
	db.pragma('journal_mode = WAL');
	db.pragma('synchronous = FULL');
	db.pragma('foreign_keys = ON');
	// To look for names without minding accents or capitals.
	db.function('plain', { deterministic: true }, (text) => normalize(String(text)));
	migrate(db);
	return db;
}

function migrate(db: Db) {
	db.transaction(() => {
		const version = db.pragma('user_version', { simple: true }) as number;
		if (version > MIGRATIONS.length)
			throw new Error(`Database version ${version} is newer than this app (${MIGRATIONS.length})`);
		for (const sql of MIGRATIONS.slice(version)) db.exec(sql);
		db.pragma(`user_version = ${MIGRATIONS.length}`);
	}).immediate();
}

export const dbFile = () => process.env.DATABASE_FILE || 'data/vagantes.db';

let shared: Db | undefined;
/** Opened on first use, so building the app never touches a database. */
export const db = (): Db => (shared ??= openDb(dbFile()));
export function closeDb() {
	shared?.close();
	shared = undefined;
}
