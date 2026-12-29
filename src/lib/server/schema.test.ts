import Database from 'better-sqlite3';
import { readFileSync, rmSync } from 'node:fs';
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
const at = (version: number) => {
	clear();
	const old = new Database(file);
	old.function('plain', { deterministic: true }, (text) => normalize(String(text)));
	for (const sql of MIGRATIONS.slice(0, version)) old.exec(sql);
	old.pragma(`user_version = ${version}`);
	return old;
};

test('numbers left behind by what was erased are not used again', () => {
	const old = at(7);
	old.exec(`INSERT INTO city VALUES (1, 'X', '', 'PT', 38, -9, 'Europe/Lisbon', 1);
		INSERT INTO user (id, name, created_at, suspended_by, digest_jam) VALUES (1, 'Ana', 0, 9, 0), (2, 'Bo', 0, NULL, 6);
		INSERT INTO jam (id, kind, organizer_id, title, city_id, area, address, lat, lon, public_lat, public_lon,
			approval, capacity, first_start, created_at, merged_into)
			VALUES (3, 'user', 1, 'A', 1, '', '', 38, -9, 38, -9, 0, 2, '2027-01-01T20:00', 0, NULL),
				(4, 'user', 1, 'B', 1, '', '', 38, -9, 38, -9, 0, 2, '2027-01-01T20:00', 0, 3);
		INSERT INTO occurrence (id, jam_id, series_date, starts, starts_at, ends_at)
			VALUES (1, 3, '2027-01-01', '2027-01-01T20:00', 1, 2);
		INSERT INTO seat (occurrence_id, user_id, status, created_at) VALUES (1, 1, 'approved', 0), (1, 2, 'approved', 0);
		CREATE TABLE lost (text TEXT); INSERT INTO lost VALUES ('${'ERASED'.repeat(50)}'); DROP TABLE lost;`);
	old.close();
	expect(readFileSync(file).includes('ERASED')).toBe(true);

	const db = openDb(file);
	expect(db.prepare('SELECT id, title, merged_into, capacity FROM jam').all()).toEqual([
		{ id: 3, title: 'A', merged_into: null, capacity: 2 },
		{ id: 4, title: 'B', merged_into: 3, capacity: 2 }
	]);
	expect(db.prepare('SELECT user_id FROM seat ORDER BY 1').pluck().all()).toEqual([1, 2]);
	expect(db.prepare('SELECT id FROM jam_geo').pluck().all()).toEqual([3, 4]);
	expect(db.pragma('foreign_keys', { simple: true })).toBe(1);
	expect(readFileSync(file).includes('ERASED')).toBe(false);

	const next = (sql: string) => Number(db.prepare(sql).run().lastInsertRowid);
	const report = `INSERT INTO report (code, lang, reason, text, created_at) VALUES ('c', 'es', 'spam', 'T', 9)`;
	expect(next(report)).toBe(10);
	db.exec('DELETE FROM report');
	expect(next(report)).toBe(11);
	// The triggers are back: a seat given up in a full jam is written down.
	db.exec('DELETE FROM user WHERE id = 2');
	expect(db.prepare('SELECT occurrence_id, user_id FROM freed').all()).toEqual([
		{ occurrence_id: 1, user_id: 2 }
	]);
	expect(next(`INSERT INTO user (name, created_at) VALUES ('Cy', 0)`)).toBe(3);
	expect(
		next(`INSERT INTO jam (kind, organizer_id, title, city_id, area, address, lat, lon, public_lat,
			public_lon, approval, first_start, created_at)
			VALUES ('user', 1, 'C', 1, '', '', 38, -9, 38, -9, 0, '2027-01-01T20:00', 0)`)
	).toBe(7);
	db.exec('DELETE FROM jam WHERE id = 7');
	expect(db.prepare('SELECT id FROM jam_geo').pluck().all()).toEqual([3, 4]);
	db.close();
});

test('reports from before keep their messages, decisions and links', () => {
	const old = at(6);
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
