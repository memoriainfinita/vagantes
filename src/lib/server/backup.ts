import { Decrypter, Encrypter } from 'age-encryption';
import { createReadStream, createWriteStream, existsSync } from 'node:fs';
import { appendFile, mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { User } from './accounts.ts';
import { openDb, type Db } from './db.ts';
import { eraseAccount } from './leaving.ts';

const DAY = 86_400_000;
/** Whoever erases their account is still in the copies until these go. The app says so. */
export const KEEP_DAYS = 14;
const COPY = /^vagantes-(\d{4}-\d\d-\d\d)\.db\.gz\.age$/;
/** Accounts erased while there are copies with them: only their number and when. */
const ERASED = 'erased.txt';

const dayOf = (now: number) => new Date(now).toISOString().slice(0, 10);
type Bytes = ReadableStream<Uint8Array<ArrayBuffer>>;
// Node and the browsers name the same streams with different types.
const read = (file: string) => Readable.toWeb(createReadStream(file)) as unknown as Bytes;
const write = (stream: ReadableStream, file: string) =>
	pipeline(
		Readable.fromWeb(stream as Parameters<typeof Readable.fromWeb>[0]),
		createWriteStream(file, { mode: 0o600 })
	);

/**
 * Leaves the copy of the day in `dir`, that only whoever has the private key of `recipient` can
 * read, and removes the old ones. Returns its file, or null when it was already made.
 */
export async function backup(
	db: Db,
	dir: string,
	recipient: string,
	{ now = Date.now(), again = false } = {}
): Promise<string | null> {
	const file = join(dir, `vagantes-${dayOf(now)}.db.gz.age`);
	if (!again && existsSync(file)) return null;
	const encrypter = new Encrypter();
	encrypter.addRecipient(recipient);
	await mkdir(dir, { recursive: true });
	// Next to the database, because the folder of the copies may be sent elsewhere at any moment.
	const plain = `${db.name}.copy`;
	try {
		db.prepare(`INSERT OR REPLACE INTO setting VALUES ('backup', ?)`).run(String(now));
		await db.backup(plain);
		const zipped = read(plain).pipeThrough(new CompressionStream('gzip'));
		await write(await encrypter.encrypt(zipped), `${file}.part`);
		await rename(`${file}.part`, file);
	} finally {
		await rm(plain, { force: true });
	}
	const oldest = now - KEEP_DAYS * DAY;
	for (const name of await readdir(dir)) {
		const day = COPY.exec(name)?.[1];
		if (day && day < dayOf(oldest)) await rm(join(dir, name));
	}
	const erased = await readErased(dir);
	const recent = erased.filter(({ at }) => at >= oldest - DAY);
	if (recent.length < erased.length)
		await writeFile(join(dir, ERASED), recent.map(({ id, at }) => `${id} ${at}\n`).join(''));
	return file;
}

async function readErased(dir: string) {
	const file = join(dir, ERASED);
	if (!existsSync(file)) return [];
	return (await readFile(file, 'utf8'))
		.split('\n')
		.filter(Boolean)
		.map((line) => {
			const [id, at] = line.split(' ').map(Number);
			return { id, at };
		});
}
/** So that restoring a copy does not bring back whoever erased their account after it. */
export async function noteErased(dir: string, userId: number, now = Date.now()) {
	await mkdir(dir, { recursive: true });
	await appendFile(join(dir, ERASED), `${userId} ${now}\n`);
}

/**
 * Puts a copy in the place of the database, which is kept aside. The app has to be stopped.
 * Returns how many accounts were erased again, and where the database that was there is now.
 */
export async function restore(file: string, identity: string, target: string, now = Date.now()) {
	const decrypter = new Decrypter();
	decrypter.addIdentity(identity);
	const fresh = `${target}.restored`;
	await mkdir(dirname(target), { recursive: true });
	for (const end of ['', '-wal', '-shm']) await rm(fresh + end, { force: true });
	let erased = 0;
	try {
		const zipped = (await decrypter.decrypt(read(file))) as Bytes;
		await write(zipped.pipeThrough(new DecompressionStream('gzip')), fresh);
		const db = openDb(fresh);
		try {
			if (db.pragma('integrity_check', { simple: true }) !== 'ok')
				throw new Error('The copy is damaged');
			const made = Number(
				db.prepare(`SELECT value FROM setting WHERE key = 'backup'`).pluck().get()
			);
			const find = db.prepare<[number], User>(
				'SELECT id, name, email, role, created_at AS createdAt FROM user WHERE id = ?'
			);
			for (const { id, at } of await readErased(dirname(file))) {
				const user = at >= made && find.get(id);
				if (!user) continue;
				eraseAccount(db, user, now);
				erased++;
			}
			// What was waiting then has already been sent, or is no longer news. Nobody stays signed
			// in: among the sessions of the copy there may be some closed since, as on a lost phone.
			db.exec('DELETE FROM notice; DELETE FROM freed; DELETE FROM session; DELETE FROM challenge;');
		} finally {
			db.close();
		}
	} catch (error) {
		for (const end of ['', '-wal', '-shm']) await rm(fresh + end, { force: true });
		throw error;
	}
	const aside = existsSync(target) ? `${target}.before-${now}` : null;
	if (aside)
		for (const end of ['', '-wal', '-shm'])
			if (existsSync(target + end)) await rename(target + end, aside + end);
	await rename(fresh, target);
	return { erased, aside };
}

/** One a day, when the instance says where and for whom. */
export function startBackups(db: () => Db) {
	const { BACKUP_DIR: dir, BACKUP_KEY: key } = process.env;
	if (!dir || !key) {
		if (dir || key) console.error('Backups need both BACKUP_DIR and BACKUP_KEY. None is made.');
		return;
	}
	let busy = false;
	const turn = async () => {
		if (busy) return;
		busy = true;
		try {
			await backup(db(), dir, key);
		} catch (error) {
			console.error('Backup could not be made:', error);
		} finally {
			busy = false;
		}
	};
	void turn();
	setInterval(() => void turn(), 3_600_000).unref();
}
