import { rmSync } from 'node:fs';
import { dbFile, openDb } from '../src/lib/server/db.ts';
import { insertExamples } from '../src/lib/server/examples.ts';

for (const end of ['', '-wal', '-shm']) rmSync(dbFile() + end, { force: true });
rmSync(process.env.MAIL_DIR!, { recursive: true, force: true });
const db = openDb(dbFile());
insertExamples(db);
// What the tests publish goes to another city: those of the listing count the jams of Lisbon.
db.exec(
	`INSERT INTO city VALUES (2735943, 'Porto', 'Porto', 'PT', 41.14961, -8.61099, 'Europe/Lisbon', 249633)`
);
db.exec(`INSERT INTO city_alias VALUES ('porto', 2735943)`);
// One account per browser and test, so that they can run at once.
const add = db.prepare('INSERT INTO user (name, email, created_at) VALUES (?, ?, ?)');
const twoMonthsAgo = Date.now() - 60 * 86_400_000;
for (const browser of ['chrome', 'firefox'])
	for (const use of [
		'code',
		'link',
		'invite',
		'change',
		'sessions',
		'look',
		'host',
		'early',
		'guest1',
		'series',
		'marking',
		'venue',
		'plain',
		'jams',
		'profile',
		'private',
		'chosen',
		'leaving',
		'unscripted',
		'people',
		'talk',
		'answer',
		'rude',
		'plaintalk',
		'teller',
		'told',
		'device',
		'plainnotice',
		'goer'
	])
		add.run(use === 'guest1' ? 'Bo' : 'Ada', `${use}.${browser}@example.org`, twoMonthsAgo);
for (const browser of ['chrome', 'firefox'])
	add.run('Cy', `fresh.${browser}@example.org`, Date.now() - 86_400_000);
// Two of them, because an appeal goes to someone else.
const admin = db.prepare(
	`INSERT INTO user (name, email, role, created_at) VALUES (?, ?, 'admin', ?)`
);
for (const browser of ['chrome', 'firefox'])
	for (const use of ['admin1', 'admin2'])
		admin.run(`Eva ${use}`, `${use}.${browser}@example.org`, twoMonthsAgo);
db.close();
const app = '../build/index.js';
await import(app);
