import { createDecipheriv, createECDH, hkdfSync, randomBytes, type ECDH } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { Payload } from '#lib/notices.ts';
import type { User } from './accounts.ts';
import { block } from './blocks.ts';
import { openDb, type Db } from './db.ts';
import { deliver, remind, tellFreed, type Ways } from './delivery.ts';
import { cancelAll, readData, readDate, writeData, writeDate } from './editing.ts';
import { insertExamples, LISBON } from './examples.ts';
import { follow, follows, setFollowedGenres, tellNewJams, unfollow } from './follows.ts';
import { addGuest } from './guests.ts';
import { createJam, getJam, type NewJam } from './jams.ts';
import { eraseAccount, exportData } from './leaving.ts';
import { postLetter, setWants } from './notices.ts';
import * as push from './push.ts';
import * as reports from './reports.ts';
import * as rooms from './rooms.ts';
import * as seats from './seats.ts';

// Thursday, 17:40 in Lisbon.
const NOW = Date.UTC(2027, 0, 14, 17, 40);
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const ORIGIN = 'https://jams.example';
let db: Db;
let ana: User, bo: User, cy: User;
beforeEach(() => {
	db = openDb(':memory:');
	insertExamples(db, NOW);
	const person = (name: string): User => {
		const createdAt = NOW - 40 * DAY;
		const email = `${name.toLowerCase()}@example.org`;
		const { lastInsertRowid } = db
			.prepare('INSERT INTO user (name, email, created_at) VALUES (?, ?, ?)')
			.run(name, email, createdAt);
		return { id: Number(lastInsertRowid), name, email, role: 'member', createdAt };
	};
	[ana, bo, cy] = ['Ana', 'Bo', 'Cy'].map(person);
});
const make = (jam: Partial<NewJam> = {}, now = NOW - 3 * DAY) =>
	createJam(
		db,
		{
			kind: 'user',
			organizerId: ana.id,
			title: 'Taller',
			cityId: LISBON,
			area: 'Alcântara',
			address: 'Rua 1',
			lat: 38.7293,
			lon: -9.1664,
			starts: '2027-01-15T20:00',
			genres: ['rock'],
			...jam
		},
		now
	);
const at = (id: number, date?: string) => getJam(db, id, date, ana.id, NOW)!.occurrenceId;
const starts = Date.UTC(2027, 0, 15, 20);

/** What would leave by email at that time: to whom, and the first line. */
async function mailed(now = NOW + MINUTE) {
	const sent: string[] = [];
	const ways: Ways = {
		mail: (to, { text }) => {
			sent.push(`${to.split('@')[0]}: ${text.split('\n')[0]}`);
			return Promise.resolve();
		},
		push: () => Promise.reject(new Error('Nobody has it on'))
	};
	while (await deliver(db, ORIGIN, now, ways));
	return sent.sort();
}
const queued = () => db.prepare('SELECT count(*) FROM notice').pluck().get();

describe('reminders', () => {
	test('a day and two hours before, once each', async () => {
		const id = make();
		seats.join(db, at(id), bo.id, NOW - 2 * DAY);
		await mailed();
		remind(db, starts - DAY - MINUTE);
		expect(await mailed()).toEqual([]);
		remind(db, starts - DAY);
		expect(await mailed(starts - DAY)).toEqual([
			'ana: Mañana a las 20:00. Rua 1, Alcântara',
			'bo: Mañana a las 20:00. Rua 1, Alcântara'
		]);
		remind(db, starts - 3 * HOUR);
		expect(await mailed(starts - 3 * HOUR)).toEqual([]);
		remind(db, starts - 2 * HOUR);
		remind(db, starts - 2 * HOUR + MINUTE);
		expect(await mailed(starts - 2 * HOUR + MINUTE)).toEqual([
			'ana: Hoy a las 20:00. Rua 1, Alcântara',
			'bo: Hoy a las 20:00. Rua 1, Alcântara'
		]);
	});

	test('not to whoever has just joined, asked, or left', async () => {
		const id = make({ approval: true });
		const date = at(id);
		seats.join(db, date, bo.id, starts - 5 * HOUR);
		seats.approve(db, date, bo.id, starts - 5 * HOUR);
		seats.join(db, date, cy.id, NOW);
		await mailed(starts - 4 * HOUR);
		remind(db, starts - 4 * HOUR);
		expect(await mailed(starts - 4 * HOUR)).toEqual(['ana: Hoy a las 20:00. Rua 1, Alcântara']);
		remind(db, starts - HOUR);
		seats.leave(db, date, bo.id, starts - HOUR);
		expect(await mailed(starts - HOUR)).toEqual(['ana: Hoy a las 20:00. Rua 1, Alcântara']);
	});

	test('again for a new time, and none for what is cancelled or late', async () => {
		const id = make();
		remind(db, starts - DAY);
		await mailed(starts - DAY);
		writeData(db, id, { ...readData(db, id), starts: '2027-01-18T20:00' }, NOW);
		remind(db, starts + 2 * DAY);
		expect(await mailed(starts + 2 * DAY)).toHaveLength(1);
		remind(db, starts + 3 * DAY - HOUR);
		expect(await mailed(starts + 3 * DAY + MINUTE)).toEqual([]);
		const other = make();
		cancelAll(db, other, NOW);
		remind(db, starts - HOUR);
		expect(await mailed(starts - HOUR)).toEqual([]);
	});
});

describe('changes', () => {
	test('reach those who go, asked or saved it, and not whoever makes them', async () => {
		const id = make({ approval: true });
		const date = at(id);
		seats.join(db, date, bo.id, NOW);
		seats.setSaved(db, id, cy.id, true, NOW);
		await mailed();
		const data = readData(db, id);
		writeData(db, id, { ...data, description: 'Otra', needs: ['bass'] }, NOW);
		expect(await mailed()).toEqual([]);
		writeData(db, id, { ...data, starts: '2027-01-15T21:30', address: 'Rua 2', cost: 'paid' }, NOW);
		// Without a seat the address stays hidden.
		const text = 'Nueva hora: Mañana a las 21:30. Nuevo sitio: Alcântara. Nuevo precio: De pago.';
		expect(await mailed()).toEqual([`bo: ${text}`, `cy: ${text}`]);
	});

	test('each one is told of their dates', async () => {
		const id = make({ recurrence: 'weekly' });
		seats.join(db, at(id, '2027-01-15'), bo.id, NOW);
		seats.join(db, at(id, '2027-01-22'), cy.id, NOW);
		await mailed();
		const cancel = (cancelled: boolean) => {
			const occurrence = at(id, '2027-01-22');
			writeDate(db, occurrence, { ...readDate(db, occurrence), cancelled }, NOW);
		};
		cancel(true);
		expect(await mailed()).toEqual(['cy: Cancelada: viernes, 22 de enero.']);
		cancel(false);
		expect(await mailed()).toEqual(['cy: Vuelve a celebrarse: viernes, 22 de enero.']);
		cancelAll(db, id, NOW);
		expect(await mailed()).toEqual([
			'bo: Esta jam está cancelada.',
			'cy: Esta jam está cancelada.'
		]);
	});

	test('erasing the account, or taking it down, tells those who were going', async () => {
		const [one, two] = [make(), make({ title: 'Otra' })];
		for (const id of [one, two]) seats.join(db, at(id), bo.id, NOW);
		await mailed();
		const report = { reporterId: cy.id, email: null, lang: 'es', reason: 'danger' } as const;
		const { id } = reports.fileReport(db, { ...report, text: 'X', jamId: two }, NOW) as {
			id: number;
		};
		reports.decide(db, id, bo.id, 'remove', 'Y', 'honest', NOW);
		expect(await mailed()).toEqual(['bo: Esta jam se ha retirado tras una denuncia.']);
		eraseAccount(db, ana, NOW);
		expect(await mailed()).toContain('bo: Esta jam está cancelada.');
	});
});

describe('seats', () => {
	test('whoever organises knows who asks, and who asks knows the answer', async () => {
		const id = make({ approval: true });
		seats.join(db, at(id), bo.id, NOW);
		expect(await mailed(NOW)).toEqual([]);
		expect(await mailed()).toEqual(['ana: Bo pide plaza: viernes, 15 de enero']);
		seats.approve(db, at(id), bo.id, NOW);
		expect(await mailed()).toEqual(['bo: Tienes plaza. Mañana a las 20:00. Rua 1, Alcântara']);
		seats.decline(db, at(id), bo.id, NOW);
		expect(await mailed()).toEqual(['bo: Ya no tienes plaza desde el viernes, 15 de enero']);
		// What comes and goes is told once, as it ended.
		const open = make();
		for (let i = 0; i < 3; i++) {
			seats.join(db, at(open), cy.id, NOW);
			seats.leave(db, at(open), cy.id, NOW);
		}
		expect(await mailed()).toEqual(['ana: Cy deja su plaza: viernes, 15 de enero']);
	});

	test('a free one is told to those who saved it, however it was freed', async () => {
		const id = make({ capacity: 2 });
		seats.join(db, at(id), bo.id, NOW);
		for (const who of [bo, cy]) seats.setSaved(db, id, who.id, true, NOW);
		await mailed();
		const free = 'cy: Hay una plaza libre. Mañana a las 20:00';
		const told = async () => {
			tellFreed(db, NOW);
			return (await mailed()).filter((line) => line.includes('libre'));
		};
		expect(await told()).toEqual([]);
		seats.leave(db, at(id), bo.id, NOW);
		expect(await told()).toEqual([free]);
		seats.join(db, at(id), bo.id, NOW);
		block(db, ana.id, bo.id, NOW);
		expect(await told()).toEqual([free]);
		const dan = Number(
			db.prepare(`INSERT INTO user (name, created_at) VALUES ('Dan', 0)`).run().lastInsertRowid
		);
		seats.join(db, at(id), dan, NOW);
		writeData(db, id, { ...readData(db, id), capacity: 3 }, NOW);
		expect(await told()).toEqual([free]);
		// Taken before it left.
		seats.leave(db, at(id), dan, NOW);
		tellFreed(db, NOW);
		expect(await told()).toEqual([]);
	});

	test('invitations to a private jam', async () => {
		const id = make({ visibility: 'list' });
		addGuest(db, id, bo.id, NOW);
		expect(await mailed()).toEqual(['bo: Ana te invita. Mañana a las 20:00']);
	});
});

describe('new jams', () => {
	const morning = Date.UTC(2027, 0, 15, 10, 5);
	const at10 = async (now = morning) => {
		tellNewJams(db, now);
		return mailed(now);
	};
	const later = { starts: '2027-01-20T20:00' };

	test('are told together, twice a day at most, only those published since', async () => {
		make({ ...later, title: 'Vieja' });
		follow(db, bo.id, LISBON, NOW);
		make({ ...later, title: 'Una' });
		make({ ...later, title: 'Dos', approval: true });
		make({ ...later, title: 'Privada', visibility: 'list' });
		make({ ...later, title: 'Suya', organizerId: bo.id });
		make({ ...later, title: 'Lejos', lat: 41.15, lon: -8.61 });
		expect(await at10(morning - HOUR)).toEqual([]);
		tellNewJams(db, morning);
		let letter = '';
		await deliver(db, ORIGIN, morning, {
			mail: (to, { subject, text }) => {
				letter = `${to}\n${subject}\n${text}`;
				return Promise.resolve();
			},
			push: () => Promise.resolve('failed')
		});
		expect(letter).toMatch(/^bo@example.org\n2 jams nuevas en Lisboa\nUna\. .*\n.*\n\nDos\. /);
		expect(letter).not.toMatch(/Rua 1|Vieja|Privada|Suya|Lejos/);
		make({ ...later, title: 'Tres' });
		expect(await at10(morning + HOUR)).toEqual([]);
		expect(await at10(morning + 8 * HOUR)).toEqual([
			'bo: Tres. Miércoles, 20 de enero a las 20:00. Lisboa'
		]);
	});

	test('only of the genres chosen, and nothing from those blocked or once it stops', async () => {
		follow(db, bo.id, LISBON, NOW);
		setFollowedGenres(db, bo.id, ['jazz', 'blues']);
		make({ ...later, title: 'Rock' });
		make({ ...later, title: 'Jazz', genres: ['jazz'] });
		make({ ...later, title: 'De Cy', genres: ['blues'], organizerId: cy.id });
		block(db, bo.id, cy.id, NOW);
		expect(await at10()).toEqual(['bo: Jazz. Miércoles, 20 de enero a las 20:00. Lisboa']);
		unfollow(db, bo.id, LISBON);
		expect(follows(db, bo.id, LISBON)).toBe(false);
		make({ ...later, title: 'Más', genres: ['jazz'] });
		expect(await at10(morning + 8 * HOUR)).toEqual([]);
	});
});

describe('chats', () => {
	test('by email, once until it is opened, without what it says', async () => {
		seats.join(db, at(make()), bo.id, NOW);
		await mailed();
		const { room } = rooms.send(db, ana.id, { person: bo.id }, 'Secreto', NOW) as { room: number };
		expect(await mailed(NOW + 4 * MINUTE)).toEqual([]);
		expect(await mailed(NOW + 5 * MINUTE)).toEqual(['bo: Ana ha escrito']);
		rooms.send(db, ana.id, { room }, 'Más', NOW);
		expect(await mailed(NOW + HOUR)).toEqual([]);
		rooms.markRead(db, room, bo.id);
		rooms.send(db, ana.id, { room }, 'Uno', NOW);
		rooms.send(db, ana.id, { room }, 'Dos', NOW);
		expect(queued()).toBe(1);
		expect(await mailed(NOW + HOUR)).toEqual(['bo: 2 mensajes nuevos']);
	});

	test('nothing when it was read in time, or is silenced', async () => {
		const { room } = rooms.send(db, ana.id, { person: bo.id }, 'Hola', NOW) as { room: number };
		rooms.markRead(db, room, bo.id);
		expect(await mailed(NOW + HOUR)).toEqual([]);
		rooms.send(db, bo.id, { room }, 'Hola', NOW);
		rooms.setMuted(db, room, ana.id, true);
		expect(await mailed(NOW + HOUR)).toEqual([]);
	});
});

describe('the queue', () => {
	test('leaves out what someone does not want, and suspended accounts', async () => {
		setWants(db, bo.id, new Set(['reminder']));
		addGuest(db, make({ visibility: 'list' }), bo.id, NOW);
		expect(await mailed()).toEqual([]);
		expect(queued()).toBe(0);
		db.prepare('UPDATE user SET suspended_by = 1 WHERE id = ?').run(cy.id);
		addGuest(db, make({ visibility: 'list' }), cy.id, NOW);
		expect(await mailed()).toEqual([]);
	});

	test('tries again later, a few times, and does not send twice', async () => {
		const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
		postLetter(db, { email: 'x@example.org', lang: 'en' }, 'erased');
		let tries = 0;
		const failing: Ways = {
			mail: () => {
				tries++;
				return Promise.reject(new Error('down'));
			},
			push: () => Promise.resolve('failed')
		};
		const from = Date.now();
		await deliver(db, ORIGIN, from + 1, failing);
		await deliver(db, ORIGIN, from + 2, failing);
		expect([tries, queued()]).toEqual([1, 1]);
		expect(await mailed(from + 2 * MINUTE)).toEqual([
			'x: We have erased your account and your data. You will not get more emails.'
		]);
		expect(queued()).toBe(0);
		postLetter(db, { email: 'x@example.org', lang: 'en' }, 'erased');
		tries = 0;
		for (let day = 1; day < 10; day++) await deliver(db, ORIGIN, from + day * DAY, failing);
		expect([tries, queued()]).toEqual([6, 0]);
		quiet.mockRestore();
	});

	test('what happens while one is being sent is not lost', async () => {
		const { room } = rooms.send(db, ana.id, { person: bo.id }, 'Uno', NOW) as { room: number };
		rooms.send(db, bo.id, { room }, 'Vale', NOW);
		rooms.markRead(db, room, bo.id);
		db.prepare('DELETE FROM notice').run();
		rooms.send(db, ana.id, { room }, 'Dos', NOW);
		await deliver(db, ORIGIN, NOW + HOUR, {
			mail: () => {
				rooms.send(db, ana.id, { room }, 'Tres', NOW);
				return Promise.resolve();
			},
			push: () => Promise.resolve('failed')
		});
		expect(queued()).toBe(1);
	});
});

describe('devices', () => {
	const session = (who: User) =>
		Number(
			db
				.prepare(
					`INSERT INTO session (token_hash, user_id, device, created_at, seen_at) VALUES (?, ?, '', 0, 0)`
				)
				.run(randomBytes(8).toString('hex'), who.id).lastInsertRowid
		);
	const browser = (endpoint: string) => {
		const ecdh = createECDH('prime256v1');
		const auth = randomBytes(16);
		const keys = { p256dh: ecdh.generateKeys('base64url'), auth: auth.toString('base64url') };
		return { ecdh, auth, subscription: { endpoint, keys } };
	};
	/** As a browser does it, by RFC 8291 and 8188. */
	function decrypt(body: Buffer, ecdh: ECDH, auth: Buffer) {
		const salt = body.subarray(0, 16);
		const server = body.subarray(21, 21 + body[20]);
		const sealed = body.subarray(21 + body[20]);
		const derive = (secret: Buffer, salt: Buffer, info: Buffer | string, length: number) =>
			Buffer.from(hkdfSync('sha256', secret, salt, info, length));
		const info = Buffer.concat([Buffer.from('WebPush: info\0'), ecdh.getPublicKey(), server]);
		const key = derive(ecdh.computeSecret(server), auth, info, 32);
		const decipher = createDecipheriv(
			'aes-128-gcm',
			derive(key, salt, 'Content-Encoding: aes128gcm\0', 16),
			derive(key, salt, 'Content-Encoding: nonce\0', 12)
		);
		decipher.setAuthTag(sealed.subarray(-16));
		const text = Buffer.concat([decipher.update(sealed.subarray(0, -16)), decipher.final()]);
		return JSON.parse(text.subarray(0, text.lastIndexOf(2)).toString()) as Payload;
	}
	afterEach(() => vi.unstubAllEnvs());

	test('only known services, with complete keys', () => {
		const { keys } = browser('').subscription;
		const parse = (endpoint: string, change = {}) =>
			push.parseSubscription({ endpoint, keys: { ...keys, ...change } });
		for (const good of [
			'https://fcm.googleapis.com/fcm/send/x',
			'https://updates.push.services.mozilla.com/wpush/v2/x',
			'https://web.push.apple.com/x',
			'https://wns2-par02p.notify.windows.com/w/?token=x'
		])
			expect(parse(good)).toEqual({ endpoint: good, keys });
		for (const bad of [
			'http://fcm.googleapis.com/x',
			'https://fcm.googleapis.com.evil.example/x',
			'https://evilnotify.windows.com.example/x',
			'https://127.0.0.1/x',
			'https://web.push.apple.com:8080/x',
			'x'
		])
			expect(parse(bad)).toBeNull();
		expect(parse('https://web.push.apple.com/x', { auth: 'AAAA' })).toBeNull();
		expect(push.parseSubscription(null)).toBeNull();
	});

	test('receive it encrypted instead of by email, until they no longer exist', async () => {
		const received: { headers: Record<string, unknown>; body: Buffer }[] = [];
		let status = 201;
		const server = createServer((request, response) => {
			const parts: Buffer[] = [];
			request.on('data', (part: Buffer) => parts.push(part));
			request.on('end', () => {
				received.push({ headers: request.headers, body: Buffer.concat(parts) });
				response.writeHead(status).end();
			});
		}).listen(0, '127.0.0.1');
		await once(server, 'listening');
		const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
		vi.stubEnv('PUSH_ORIGINS', origin);
		const { ecdh, auth, subscription } = browser(`${origin}/send/1`);
		push.subscribe(db, session(bo), push.parseSubscription(subscription)!);

		const mails: string[] = [];
		const ways: Ways = {
			mail: (to) => {
				mails.push(to);
				return Promise.resolve();
			},
			push: push.sendPush
		};
		rooms.send(db, ana.id, { person: bo.id }, 'Hola, Bo', NOW);
		await deliver(db, ORIGIN, NOW + 10_000, ways);
		expect(received).toHaveLength(1);
		const [{ headers, body }] = received;
		expect(headers).toMatchObject({
			'content-encoding': 'aes128gcm',
			urgency: 'high',
			ttl: '86400',
			topic: expect.stringMatching(/^chat-\d+$/) as string,
			authorization: expect.stringMatching(/^vapid t=.+, k=.+/) as string
		});
		expect(body.toString('latin1')).not.toContain('Hola');
		expect(decrypt(body, ecdh, auth)).toMatchObject({ title: 'Ana', body: 'Hola, Bo', lang: 'es' });
		expect([mails, queued()]).toEqual([[], 0]);

		status = 410;
		addGuest(db, make({ visibility: 'list' }), bo.id, NOW);
		await deliver(db, ORIGIN, NOW + MINUTE, ways);
		expect(mails).toEqual(['bo@example.org']);
		expect(push.subscriptionsOf(db, bo.id)).toEqual([]);
		server.close();
	});

	test('one that is down gets some time before the email', async () => {
		push.subscribe(db, session(bo), browser('https://web.push.apple.com/1').subscription);
		addGuest(db, make({ visibility: 'list' }), bo.id, NOW);
		const mails: string[] = [];
		const ways: Ways = {
			mail: (to) => {
				mails.push(to);
				return Promise.resolve();
			},
			push: () => Promise.resolve('failed')
		};
		for (const after of [1, 3]) await deliver(db, ORIGIN, NOW + after * MINUTE, ways);
		expect(mails).toEqual([]);
		await deliver(db, ORIGIN, NOW + 10 * MINUTE, ways);
		expect(mails).toEqual(['bo@example.org']);
	});

	test('belong to the session, and the keys do not change', () => {
		const [one, two] = [session(ana), session(bo)];
		const { subscription } = browser('https://web.push.apple.com/1');
		push.subscribe(db, one, subscription);
		// Someone else signs in with the same browser.
		push.subscribe(db, two, subscription);
		expect([push.isSubscribed(db, one), push.isSubscribed(db, two)]).toEqual([false, true]);
		db.prepare('DELETE FROM session WHERE id = ?').run(two);
		expect(push.subscriptionsOf(db, bo.id)).toEqual([]);
		expect(push.pushKeys(db)).toEqual(push.pushKeys(db));
	});
});

test('leaving takes what was waiting, and the export has what someone follows', async () => {
	follow(db, bo.id, LISBON, NOW);
	setFollowedGenres(db, bo.id, ['jazz']);
	setWants(db, bo.id, new Set(['chat']));
	expect(exportData(db, bo)).toMatchObject({
		follows: [{ city: 'Lisbon' }],
		followedGenres: [{ key: 'jazz' }],
		noticesOff: expect.arrayContaining([{ kind: 'reminder' }]) as unknown
	});
	addGuest(db, make({ visibility: 'list' }), bo.id, NOW);
	eraseAccount(db, bo, NOW);
	expect(await mailed()).toEqual([]);
	expect(db.pragma('foreign_key_check')).toEqual([]);
});
