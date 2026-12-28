import Database from 'better-sqlite3';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { normalize } from './cities.ts';
import { openDb } from './db.ts';
import { MIGRATIONS } from './schema.ts';

const file = join(tmpdir(), `vagantes-schema-${process.pid}.db`);
const clear = () => {
	for (const end of ['', '-wal', '-shm']) rmSync(file + end, { force: true });
};
afterEach(clear);

test('reports from before keep their messages, decisions and links', () => {
	clear();
	const old = new Database(file);
	old.pragma('foreign_keys = ON');
	old.function('plain', { deterministic: true }, (text) => normalize(String(text)));
	for (const sql of MIGRATIONS.slice(0, 7)) old.exec(sql);
	old.pragma('user_version = 7');
	old.exec(`INSERT INTO user (id, name, created_at) VALUES (1, 'Ana', 0), (2, 'Bo', 0);
		INSERT INTO report (id, code, reporter_id, lang, reason, text, person_id, created_at)
			VALUES (5, 'c', 1, 'es', 'spam', 'T', 2, 9);
		INSERT INTO report_message VALUES (5, 3, 'M', 8);
		INSERT INTO decision (id, report_id, admin_id, action, explanation, created_at)
			VALUES (4, 5, 1, 'warn', 'E', 10);`);
	old.close();

	const db = openDb(file);
	expect(db.prepare('SELECT code, reason, person_id FROM report').all()).toEqual([
		{ code: 'c', reason: 'spam', person_id: 2 }
	]);
	expect(db.prepare('SELECT text FROM report_message').pluck().all()).toEqual(['M']);
	expect(db.prepare('SELECT action, explanation, rule FROM decision').all()).toEqual([
		{ action: 'warn', explanation: 'E', rule: null }
	]);
	expect(db.pragma('foreign_key_check')).toEqual([]);
	// They still hang from the report and from the person.
	db.exec(`DELETE FROM user WHERE id = 2`);
	expect(db.prepare('SELECT person_id FROM report').pluck().get()).toBeNull();
	db.exec(`INSERT INTO report (code, lang, reason, text, created_at) VALUES ('d', 'es', 'illegal', 'T', 9);
		DELETE FROM report WHERE id = 5`);
	expect(db.prepare('SELECT count(*) FROM decision').pluck().get()).toBe(0);
	db.close();
});
