import { rmSync } from 'node:fs';
import { dbFile, openDb } from '../src/lib/server/db.ts';
import { insertExamples } from '../src/lib/server/examples.ts';

for (const end of ['', '-wal', '-shm']) rmSync(dbFile() + end, { force: true });
const db = openDb(dbFile());
insertExamples(db);
db.close();
const app = '../build/index.js';
await import(app);
