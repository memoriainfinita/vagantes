import { generateX25519Identity, identityToRecipient } from 'age-encryption';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import type { User } from './accounts.ts';
import { backup, noteErased, restore } from './backup.ts';
import { openDb, type Db } from './db.ts';
import { insertExamples } from './examples.ts';
import { eraseAccount } from './leaving.ts';
import { postLetter } from './notices.ts';

const NOW = Date.UTC(2027, 0, 14, 17, 40);
const DAY = 86_400_000;
let folder: string, copies: string, file: string;
let db: Db;
let identity: string, recipient: string;
beforeEach(async () => {
	folder = mkdtempSync(join(tmpdir(), 'vagantes-'));
	copies = join(folder, 'copies');
	file = join(folder, 'a.db');
	db = openDb(file);
	insertExamples(db, NOW);
	identity = await generateX25519Identity();
	recipient = await identityToRecipient(identity);
});
afterEach(() => {
	db.close();
	rmSync(folder, { recursive: true, force: true });
});
const person = (name: string): User => {
	const email = `${name.toLowerCase()}@example.org`;
	const { lastInsertRowid } = db
		.prepare('INSERT INTO user (name, email, created_at) VALUES (?, ?, ?)')
		.run(name, email, NOW);
	return { id: Number(lastInsertRowid), name, email, role: 'member', createdAt: NOW };
};
const names = (db: Db) => db.prepare('SELECT name FROM user ORDER BY id').pluck().all();

test('a copy is encrypted, and restoring it brings everything back', async () => {
	person('Ana');
	postLetter(db, { email: 'x@example.org', lang: 'en' }, 'erased');
	const jams = db.prepare('SELECT * FROM jam').all();
	const copy = (await backup(db, copies, recipient, { now: NOW }))!;
	expect(readFileSync(copy).subarray(0, 21).toString()).toBe('age-encryption.org/v1');
	expect(readFileSync(copy).includes('ana@example.org')).toBe(false);
	expect(readdirSync(copies)).toEqual(['vagantes-2027-01-14.db.gz.age']);
	expect(readdirSync(folder).filter((name) => name.includes('copy'))).toEqual([]);

	db.prepare('DELETE FROM jam').run();
	db.close();
	const { aside } = await restore(copy, identity, file, NOW);
	expect(existsSync(aside!)).toBe(true);
	db = openDb(file);
	expect(db.prepare('SELECT * FROM jam').all()).toEqual(jams);
	expect(names(db)).toContain('Ana');
	expect(db.prepare('SELECT count(*) FROM notice').pluck().get()).toBe(0);
	expect(db.pragma('foreign_key_check')).toEqual([]);
});

test('whoever erased their account after the copy does not come back', async () => {
	const [ana, bo] = [person('Ana'), person('Bo')];
	await noteErased(copies, bo.id, NOW - DAY);
	const copy = (await backup(db, copies, recipient, { now: NOW }))!;
	await noteErased(copies, ana.id, NOW + 1);
	eraseAccount(db, ana, NOW + 1);
	db.close();
	expect(await restore(copy, identity, file, NOW + DAY)).toMatchObject({ erased: 1 });
	db = openDb(file);
	expect(names(db)).not.toContain('Ana');
	expect(names(db)).toContain('Bo');
});

test('one a day, for two weeks', async () => {
	expect(await backup(db, copies, recipient, { now: NOW })).not.toBeNull();
	expect(await backup(db, copies, recipient, { now: NOW })).toBeNull();
	expect(await backup(db, copies, recipient, { now: NOW, again: true })).not.toBeNull();
	writeFileSync(join(copies, 'mine.txt'), '');
	await noteErased(copies, 1, NOW);
	for (const day of [1, 14, 15, 16]) await backup(db, copies, recipient, { now: NOW + day * DAY });
	expect(readdirSync(copies).sort()).toEqual([
		'erased.txt',
		'mine.txt',
		'vagantes-2027-01-28.db.gz.age',
		'vagantes-2027-01-29.db.gz.age',
		'vagantes-2027-01-30.db.gz.age'
	]);
	expect(readFileSync(join(copies, 'erased.txt'), 'utf8')).toBe('');
});

test('with another key, or damaged, the database stays as it was', async () => {
	const copy = (await backup(db, copies, recipient, { now: NOW }))!;
	person('Ana');
	db.close();
	await expect(restore(copy, await generateX25519Identity(), file)).rejects.toThrow();
	const bytes = readFileSync(copy);
	bytes[bytes.length - 100] ^= 1;
	writeFileSync(copy, bytes);
	await expect(restore(copy, identity, file)).rejects.toThrow();
	expect(readdirSync(folder).sort()).toEqual(['a.db', 'copies']);
	db = openDb(file);
	expect(names(db)).toContain('Ana');
});
