// Puts a copy in the place of the database. The app has to be stopped.
import { readFileSync } from 'node:fs';
import { restore } from '../src/lib/server/backup.ts';
import { dbFile } from '../src/lib/server/db.ts';

const [copy, keyFile] = process.argv.slice(2);
if (!copy || !keyFile) throw new Error('Usage: pnpm restore <copy> <file with the private key>');
const identity = readFileSync(keyFile, 'utf8')
	.split(/\s+/)
	.find((word) => word.startsWith('AGE-SECRET-KEY-'));
if (!identity) throw new Error(`There is no private key in ${keyFile}`);
const { erased, aside } = await restore(copy, identity, dbFile());
console.log(`Restored in ${dbFile()}. Everyone has to sign in again.`);
if (erased) console.log(`Accounts erased since then, erased again: ${erased}.`);
if (aside) console.log(`The database that was there is now ${aside}. Delete it when you are sure.`);
