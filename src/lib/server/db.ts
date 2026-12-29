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
	// What is erased is overwritten, or it would stay in the file and in every copy of it.
	db.pragma('secure_delete = ON');
	// To look for names without minding accents or capitals.
	db.function('plain', { deterministic: true }, (text) => normalize(String(text)));
	migrate(db);
	db.pragma('foreign_keys = ON');
	return db;
}

/** Empties the journal, which also keeps what was erased until it is written over. */
export const clearJournal = (db: Db) => db.pragma('wal_checkpoint(TRUNCATE)');

function migrate(db: Db) {
	// A table cannot be made again with them on, and inside a transaction they cannot be changed.
	db.pragma('foreign_keys = OFF');
	const before = db.pragma('user_version', { simple: true }) as number;
	db.transaction(() => {
		const version = db.pragma('user_version', { simple: true }) as number;
		if (version > MIGRATIONS.length)
			throw new Error(`Database version ${version} is newer than this app (${MIGRATIONS.length})`);
		if (version === MIGRATIONS.length) return;
		for (const sql of MIGRATIONS.slice(version)) db.exec(sql);
		if ((db.pragma('foreign_key_check') as unknown[]).length)
			throw new Error('The database could not be brought up to date: some of its data is loose');
		db.pragma(`user_version = ${MIGRATIONS.length}`);
	}).immediate();
	// Those from before did not overwrite what was erased. This leaves it out.
	if (before > 0 && before < MIGRATIONS.length) {
		db.exec('VACUUM');
		clearJournal(db);
	}
}

export const dbFile = () => process.env.DATABASE_FILE || 'data/vagantes.db';

let shared: Db | undefined;
/** Opened on first use, so building the app never touches a database. */
export const db = (): Db => (shared ??= openDb(dbFile()));
export function closeDb() {
	shared?.close();
	shared = undefined;
}
