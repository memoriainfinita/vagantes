import { rmSync } from 'node:fs';
import { dbFile, openDb } from '../src/lib/server/db.ts';
import { insertExamples } from '../src/lib/server/examples.ts';

for (const end of ['', '-wal', '-shm']) rmSync(dbFile() + end, { force: true });
rmSync(process.env.MAIL_DIR!, { recursive: true, force: true });
const db = openDb(dbFile());
insertExamples(db);
// One account per browser and test, so that they can run at once.
const add = db.prepare('INSERT INTO user (name, email, created_at) VALUES (?, ?, ?)');
const twoMonthsAgo = Date.now() - 60 * 86_400_000;
for (const browser of ['chrome', 'firefox'])
	for (const use of ['code', 'link', 'invite', 'change', 'sessions', 'look'])
		add.run('Ada', `${use}.${browser}@example.org`, twoMonthsAgo);
db.close();
const app = '../build/index.js';
await import(app);
