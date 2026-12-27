// Prints an invitation. With --admin, whoever uses it can invite without limit.
import { createInvite } from '../src/lib/server/accounts.ts';
import { dbFile, openDb } from '../src/lib/server/db.ts';

const db = openDb(dbFile());
const code = createInvite(db, { role: process.argv.includes('--admin') ? 'admin' : 'member' });
db.close();
console.log(`${process.env.ORIGIN ?? 'http://localhost:5173'}/join/${code}`);
