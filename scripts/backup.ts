// Makes the copy of today, or with "key" a pair of keys for the copies.
import { generateX25519Identity, identityToRecipient } from 'age-encryption';
import { backup } from '../src/lib/server/backup.ts';
import { dbFile, openDb } from '../src/lib/server/db.ts';

if (process.argv[2] === 'key') {
	const identity = await generateX25519Identity();
	console.log(`Public key, for BACKUP_KEY in .env:
${await identityToRecipient(identity)}

Private key. Keep it in a file outside this server: without it the copies cannot be read.
${identity}`);
} else {
	const { BACKUP_DIR: dir, BACKUP_KEY: key } = process.env;
	if (!dir || !key) throw new Error('BACKUP_DIR and BACKUP_KEY are needed. See .env.example');
	const db = openDb(dbFile());
	console.log(await backup(db, dir, key, { again: true }));
	db.close();
}
