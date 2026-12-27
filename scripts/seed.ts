// Adds invented jams in Lisbon. For development only.
import { dbFile, openDb } from '../src/lib/server/db.ts';
import { insertExamples } from '../src/lib/server/examples.ts';

const db = openDb(dbFile());
if (db.prepare('SELECT 1 FROM jam LIMIT 1').get()) {
	console.error('The database already has jams: nothing was added');
	process.exitCode = 1;
} else console.log(`${insertExamples(db).length} example jams`);
db.close();
