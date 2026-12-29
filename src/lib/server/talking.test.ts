import { beforeEach, describe, expect, test } from 'vitest';
import type { User } from './accounts.ts';
import { block, blockedBy, unblock } from './blocks.ts';
import { cityById } from './cities.ts';
import { openDb, type Db } from './db.ts';
import { readData } from './editing.ts';
import { insertExamples, LISBON } from './examples.ts';
import { addGuest, searchPeople } from './guests.ts';
import { createJam, getJam, listJams, type NewJam } from './jams.ts';
import { eraseAccount, exportData } from './leaving.ts';
import { listen, ring } from './live.ts';
import { myJams } from './mine.ts';
import { getMusician, listMusicians, readProfile, writeProfile } from './musicians.ts';
import * as reports from './reports.ts';
import * as rooms from './rooms.ts';
import * as seats from './seats.ts';
import * as venues from './venues.ts';

const NOW = Date.UTC(2027, 0, 14, 17, 40);
const DAY = 86_400_000;
let db: Db;
let ids: number[];
let ana: User, bo: User, cy: User, admin: User, other: User;
beforeEach(() => {
	db = openDb(':memory:');
	ids = insertExamples(db, NOW);
	const person = (name: string, role: User['role'] = 'member'): User => {
		const createdAt = NOW - 40 * DAY;
		const email = `${name.toLowerCase()}@example.org`;
		const { lastInsertRowid } = db
			.prepare('INSERT INTO user (name, email, role, created_at) VALUES (?, ?, ?, ?)')
			.run(name, email, role, createdAt);
		const id = Number(lastInsertRowid);
		writeProfile(db, id, name, {
			...readProfile(db, id),
			cityId: LISBON,
			instruments: ['voice']
		});
		return { id, name, email, role, createdAt };
	};
	[ana, bo, cy] = [person('Ana'), person('Bo'), person('Cy')];
	[admin, other] = [person('Admin', 'admin'), person('Other', 'admin')];
});
const make = (jam: Partial<NewJam> = {}) =>
	createJam(
		db,
		{
			kind: 'user',
			organizerId: ana.id,
			title: 'X',
			cityId: LISBON,
			area: 'Zona',
			address: 'Calle 1',
			lat: 38.7293,
			lon: -9.1664,
			starts: '2027-01-15T20:00',
			genres: ['rock'],
			...jam
		},
		NOW
	);
const see = (id: number, who: User | null, date?: string) =>
	getJam(db, id, date, who?.id ?? null, NOW);
const join = (id: number, who: User, date?: string) =>
	seats.join(db, see(id, who, date)!.occurrenceId, who.id, NOW);
const say = (who: User, to: User | number, text: string, now = NOW) =>
	rooms.send(db, who.id, typeof to === 'number' ? { room: to } : { person: to.id }, text, now);
const texts = (who: User, room: number) =>
	rooms.readRoom(db, room, who.id, {}, NOW)?.messages.map((m) => m.text);
const chatOf = (jam: number, who: User) => rooms.roomOfJam(db, jam, who.id);

describe('chats of two people', () => {
	test('a stranger gets one message until they answer', () => {
		const sent = say(ana, bo, 'Hola');
		expect(sent).toMatchObject({ heard: [ana.id, bo.id].sort((a, b) => a - b) });
		const room = sent.room!;
		expect(say(ana, room, 'Otra vez')).toEqual({ refusal: 'wait' });
		expect(say(ana, bo, 'Y otra')).toEqual({ refusal: 'wait' });
		expect(rooms.readRoom(db, room, ana.id, {}, NOW)?.refusal).toBe('wait');
		expect(say(bo, ana, 'Buenas')).toMatchObject({ room });
		expect(say(ana, room, 'Ahora sí')).toMatchObject({ room });
		expect(texts(bo, room)).toEqual(['Hola', 'Buenas', 'Ahora sí']);
		expect(rooms.readRoom(db, room, cy.id)).toBeUndefined();
		expect(say(cy, room, 'Intruso')).toEqual({ refusal: 'closed' });
	});

	test('whoever has shared a jam is not a stranger', () => {
		join(make(), bo);
		const { room } = say(ana, bo, 'Uno');
		expect(say(ana, room!, 'Dos')).toMatchObject({ room });
	});

	test('nobody starts more than ten in a day, nor one with themselves', () => {
		expect(say(ana, ana, 'Yo')).toEqual({ refusal: 'closed' });
		const strangers = Array.from(
			{ length: 11 },
			(_, i) =>
				({
					id: Number(
						db.prepare('INSERT INTO user (name, created_at) VALUES (?, 0)').run(`N${i}`)
							.lastInsertRowid
					)
				}) as User
		);
		for (const one of strangers.slice(0, 10)) expect(say(ana, one, 'Hola').refusal).toBeUndefined();
		expect(say(ana, strangers[10], 'Hola')).toEqual({ refusal: 'tooMany' });
		expect(say(ana, strangers[10], 'Hola', NOW + DAY + 1).refusal).toBeUndefined();
	});

	test('what is new, what is read and what is silenced', () => {
		const room = say(ana, bo, 'Hola').room!;
		expect(rooms.unreadRooms(db, ana.id)).toBe(0);
		expect(rooms.unreadRooms(db, bo.id)).toBe(1);
		expect(rooms.unreadRooms(db, bo.id, room)).toBe(0);
		expect(rooms.roomsOf(db, bo.id)).toMatchObject([
			{ name: 'Ana', unread: 1, last: { mine: false, text: 'Hola' } }
		]);
		rooms.setMuted(db, room, bo.id, true);
		expect(rooms.unreadRooms(db, bo.id)).toBe(0);
		rooms.setMuted(db, room, bo.id, false);
		rooms.markRead(db, room, bo.id);
		expect(rooms.unreadRooms(db, bo.id)).toBe(0);
	});

	test('long ones are read in parts', () => {
		const room = say(ana, bo, '0').room!;
		say(bo, room, '1');
		for (let i = 2; i < 120; i++) say(ana, room, String(i));
		const last = rooms.readRoom(db, room, bo.id)!;
		expect([last.messages.length, last.messages[0].text, last.older]).toEqual([50, '70', true]);
		const first = rooms.readRoom(db, room, bo.id, { before: last.messages[0].id - 50 })!;
		expect([first.messages.length, first.messages[0].text, first.older]).toEqual([20, '0', false]);
	});
});

describe('chats of a jam', () => {
	test('whoever arrives sees what comes after, and whoever leaves stops seeing it', () => {
		const id = make();
		const room = chatOf(id, ana)!;
		say(ana, room, 'Antes');
		expect(chatOf(id, bo)).toBeUndefined();
		join(id, bo);
		say(ana, room, 'Después');
		expect(texts(bo, room)).toEqual(['Después']);
		expect(texts(ana, room)).toEqual(['Antes', 'Después']);
		seats.leave(db, see(id, bo)!.occurrenceId, bo.id, NOW);
		expect(texts(bo, room)).toBeUndefined();
		join(id, bo);
		expect(texts(bo, room)).toEqual([]);
	});

	test('only with an approved seat, and out when it is taken back', () => {
		const id = make({ approval: true });
		join(id, bo);
		expect(chatOf(id, bo)).toBeUndefined();
		const date = see(id, ana)!.occurrenceId;
		seats.approve(db, date, bo.id, NOW);
		expect(chatOf(id, bo)).toBeDefined();
		seats.decline(db, date, bo.id, NOW);
		expect(chatOf(id, bo)).toBeUndefined();
	});

	test('leaving one date keeps the chat while there are others', () => {
		const id = make({ recurrence: 'weekly' });
		join(id, bo, '2027-01-15');
		join(id, bo, '2027-01-22');
		seats.leave(db, see(id, bo, '2027-01-15')!.occurrenceId, bo.id, NOW);
		expect(chatOf(id, bo)).toBeDefined();
		seats.leave(db, see(id, bo, '2027-01-22')!.occurrenceId, bo.id, NOW);
		expect(chatOf(id, bo)).toBeUndefined();
	});

	test('they are erased thirty days after the last date', () => {
		const id = make();
		say(ana, chatOf(id, ana)!, 'Hola');
		const two = say(ana, bo, 'Entre dos').room!;
		rooms.cleanRooms(db, NOW + 30 * DAY);
		expect(chatOf(id, ana)).toBeDefined();
		rooms.cleanRooms(db, NOW + 33 * DAY);
		expect(chatOf(id, ana)).toBeUndefined();
		expect(texts(bo, two)).toEqual(['Entre dos']);
	});
});

describe('blocking', () => {
	const musicians = (viewer: User) =>
		listMusicians(
			db,
			cityById(db, LISBON, 'es')!,
			{ km: 25, passing: false, page: 1 },
			'es',
			viewer.id,
			NOW
		).people.map((p) => p.name);
	const listing = (viewer: User | null) =>
		listJams(
			db,
			cityById(db, LISBON, 'es')!,
			cityById(db, LISBON, 'es')!,
			{ when: 'month', km: 25, order: 'date', page: 1 },
			NOW,
			viewer?.id
		).jams.map((j) => j.id);

	test('ends the chat of the two, for both, until it is undone', () => {
		const room = say(bo, ana, 'Hola').room!;
		say(ana, room, 'Buenas');
		block(db, ana.id, bo.id, NOW);
		expect(blockedBy(db, ana.id)).toEqual([{ id: bo.id, name: 'Bo' }]);
		expect(rooms.roomsOf(db, ana.id)).toEqual([]);
		expect(texts(ana, room)).toBeUndefined();
		// Still there to be reported.
		expect(rooms.readRoom(db, room, ana.id, { everyone: true })?.messages).toHaveLength(2);
		expect(say(bo, room, 'Oye')).toEqual({ refusal: 'closed' });
		expect(say(ana, bo, 'Oye')).toEqual({ refusal: 'closed' });
		unblock(db, ana.id, bo.id);
		expect(say(bo, room, 'Oye')).toMatchObject({ room });
	});

	test('takes them out of the own jams and keeps them out', () => {
		const id = make({ visibility: 'list' });
		const open = make();
		addGuest(db, id, bo.id, NOW);
		join(id, bo);
		join(open, bo);
		block(db, ana.id, bo.id, NOW);
		expect(see(id, bo)).toBeUndefined();
		expect(see(open, ana)!.taken).toBe(1);
		expect(chatOf(open, bo)).toBeUndefined();
		// Anyone can still see a public one, but not join.
		expect(join(open, bo)).toBe('closed');
		expect(addGuest(db, id, bo.id, NOW)).toBe(false);
		expect(searchPeople(db, 'bo', ana.id, id)).toEqual([]);
	});

	test('hides people from each other, and their jams from whoever blocked', () => {
		const id = make({ organizerId: bo.id });
		seats.setSaved(db, id, ana.id, true, NOW);
		block(db, ana.id, bo.id, NOW);
		expect(musicians(ana)).not.toContain('Bo');
		expect(musicians(bo)).not.toContain('Ana');
		expect(getMusician(db, ana.id, 'es', bo.id, NOW)).toBeUndefined();
		expect(getMusician(db, bo.id, 'es', ana.id, NOW)).toMatchObject({ blocked: true });
		expect(listing(ana)).not.toContain(id);
		expect(listing(bo)).toContain(id);
		expect(listing(null)).toContain(id);
		expect(myJams(db, ana.id, 'es', NOW)).toEqual([]);
		expect(see(id, ana)).toMatchObject({ blocked: true });
	});

	test('in a jam of someone else, only whoever blocked stops hearing', () => {
		const id = make({ organizerId: cy.id });
		join(id, ana);
		join(id, bo);
		const room = chatOf(id, cy)!;
		block(db, ana.id, bo.id, NOW);
		const { heard } = say(bo, room, 'De Bo') as { heard: number[] };
		expect(heard).not.toContain(ana.id);
		say(ana, room, 'De Ana');
		expect(texts(ana, room)).toEqual(['De Ana']);
		expect(texts(bo, room)).toEqual(['De Bo', 'De Ana']);
		expect(rooms.unreadRooms(db, ana.id)).toBe(0);
		// Whoever blocked knows that they go; the other does not see their name.
		expect(see(id, ana)!.people!.going.map((p) => p.name)).toEqual(['Ana', 'Bo']);
		expect(see(id, bo)!.people!.going.map((p) => p.name)).toEqual(['Bo']);
	});
});

describe('reports', () => {
	const about = (person: User, more: Partial<reports.NewReport> = {}) =>
		reports.fileReport(
			db,
			{
				reporterId: ana.id,
				email: null,
				lang: 'es',
				reason: 'harassment',
				text: 'Me insulta',
				personId: person.id,
				...more
			},
			NOW
		);
	const file = (...args: Parameters<typeof about>) => {
		const filed = about(...args);
		if (filed.problem) throw new Error(filed.problem);
		return filed.id;
	};
	const decide = (id: number, who: User, action: Parameters<typeof reports.decide>[3], now = NOW) =>
		reports.decide(db, id, who.id, action, 'Porque sí', 'respect', now);
	const suspended = (who: User) =>
		db.prepare('SELECT suspended_by IS NOT NULL FROM user WHERE id = ?').pluck().get(who.id) === 1;

	test('carry only the messages chosen, as the server has them', () => {
		const room = say(bo, ana, 'Insulto').room!;
		say(ana, room, 'Para');
		say(bo, room, 'Otra cosa');
		const all = rooms.readRoom(db, room, ana.id)!.messages.map((m) => m.id);
		const foreign = say(cy, bo, 'Ajeno').room!;
		const hidden = rooms.readRoom(db, foreign, bo.id)!.messages[0].id;
		const id = file(bo, { messages: { room, ids: [all[0], all[1], hidden] } });
		expect(reports.attachedTo(db, id).map((m) => m.text)).toEqual(['Insulto']);
		// They stay even if the chat does not.
		eraseAccount(db, bo, NOW);
		expect(reports.attachedTo(db, id).map((m) => m.text)).toEqual(['Insulto']);
	});

	test('in the chat of a jam the messages say who it is about', () => {
		const jamId = make({ organizerId: cy.id });
		for (const who of [ana, bo]) join(jamId, who);
		const room = chatOf(jamId, ana)!;
		say(bo, room, 'De Bo');
		say(cy, room, 'De Cy');
		const [one, two] = rooms.readRoom(db, room, ana.id)!.messages.map((m) => m.id);
		const group = (ids: number[]) =>
			about(bo, { personId: undefined, jamId, messages: { room, ids } });
		expect(group([])).toEqual({ problem: 'messages' });
		expect(group([one, two])).toEqual({ problem: 'messages' });
		const filed = group([one]) as { id: number };
		expect(reports.reportById(db, filed.id)!.person).toEqual({ id: bo.id, name: 'Bo' });
	});

	test('do nothing by themselves, and nobody decides on their own', () => {
		const id = file(admin);
		expect(suspended(admin)).toBe(false);
		expect(reports.waitingReports(db, admin.id)).toBe(0);
		expect(decide(id, admin, 'none')).toBe(false);
		expect(decide(id, other, 'withdraw')).toBe(false);
		// What is done to someone needs a rule.
		expect(reports.decide(db, id, other.id, 'warn', 'Porque sí', null, NOW)).toBe(false);
		expect(decide(id, other, 'warn')).toBe(true);
		expect(decide(id, other, 'warn')).toBe(false);
		expect(about(ana)).toEqual({ problem: 'self' });
	});

	test('a suspension cancels what was to come, and the appeal goes to someone else', () => {
		const own = make({ organizerId: bo.id });
		const foreign = make({ organizerId: cy.id });
		join(own, cy);
		join(foreign, bo);
		const id = file(bo);
		decide(id, admin, 'suspend');
		expect(suspended(bo)).toBe(true);
		expect(see(own, cy)).toMatchObject({ cancelled: true, role: 'approved' });
		expect(see(foreign, cy)!.taken).toBe(1);
		expect(getMusician(db, bo.id, 'es', ana.id, NOW)).toBeUndefined();
		expect(say(ana, bo, 'Hola')).toEqual({ refusal: 'closed' });
		expect(reports.reportsAbout(db, bo.id)).toHaveLength(1);

		expect(reports.appeal(db, id, 'reported', 'No fui yo', NOW)).toBe(true);
		expect(reports.appeal(db, id, 'reporter', 'Yo también', NOW)).toBe(false);
		expect(decide(id, admin, 'none')).toBe(false);
		expect(decide(id, other, 'none')).toBe(true);
		expect(suspended(bo)).toBe(false);
		expect(reports.reportById(db, id)!.state).toBe('closed');
	});

	test('a jam taken down is seen only by those who were going', () => {
		const id = make();
		join(id, bo);
		decide(file(ana, { reporterId: cy.id, personId: undefined, jamId: id }), admin, 'remove');
		expect(see(id, null)).toBeUndefined();
		expect(see(id, cy)).toBeUndefined();
		expect(see(id, bo)).toMatchObject({ removed: true, status: 'cancelled' });
		expect(myJams(db, bo.id, 'es', NOW).find((j) => j.id === id)?.status).toBe('cancelled');
		expect(seats.join(db, see(id, bo)!.occurrenceId, cy.id, NOW)).toBe('closed');
	});

	test('a venue that asks for it is gone, and cannot be published again', () => {
		const jamId = ids[5];
		const venue = readData(db, jamId);
		const twin = createJam(
			db,
			{ ...venue, kind: 'venue', cityId: LISBON, title: 'Copia', starts: '2027-01-16T20:00' },
			NOW
		);
		const id = file(ana, {
			reporterId: null,
			personId: undefined,
			email: 'bar@example.org',
			reason: 'venue',
			jamId
		});
		expect(decide(id, admin, 'suspend')).toBe(false);
		expect(decide(id, admin, 'withdraw')).toBe(true);
		for (const gone of [jamId, twin]) expect(see(gone, ana)).toBeUndefined();
		const publish = (change: object) =>
			venues.publish(
				db,
				ana,
				{ ...venue, kind: 'venue', cityId: LISBON, starts: '2027-01-16T20:00', ...change },
				NOW
			);
		expect(publish({})).toBe('withdrawn');
		expect(publish({ lat: venue.lat + 0.01, address: venue.address.toUpperCase() })).toBe(
			'withdrawn'
		);
		const elsewhere = publish({ lat: venue.lat + 0.01, address: 'Otra 9' });
		expect(elsewhere).toBeTypeOf('number');
		expect(venues.correct(db, elsewhere as number, ana, venue, NOW)).toBe(false);
		// Nor going back to when it was there.
		db.prepare(
			`INSERT INTO revision (id, jam_id, user_id, kind, fields, before, created_at) VALUES (999, ?, ?, 'edited', '["address"]', ?, 0)`
		).run(elsewhere, ana.id, JSON.stringify({ jam: venue }));
		expect(venues.undo(db, elsewhere as number, 999, ana, NOW)).toBe(false);
		expect(readData(db, elsewhere as number).address).toBe('Otra 9');
		expect(reports.told(db, id)).toMatchObject([{ email: 'bar@example.org', reported: false }]);

		reports.appeal(db, id, 'reporter', 'Me equivoqué', NOW);
		decide(id, other, 'none');
		expect(see(jamId, ana)).toBeDefined();
	});

	test('only whoever is affected by a decision is told of it', () => {
		const id = file(bo);
		decide(id, admin, 'none');
		expect(reports.told(db, id).map((t) => t.email)).toEqual(['ana@example.org']);
		expect(reports.reportsAbout(db, bo.id)).toEqual([]);
		const second = file(bo);
		decide(second, admin, 'warn');
		expect(reports.told(db, second).map((t) => [t.email, t.reported])).toEqual([
			['ana@example.org', false],
			['bo@example.org', true]
		]);
		const theirs = JSON.stringify(exportData(db, bo));
		expect(theirs).toContain('Porque sí');
		expect(theirs).not.toMatch(/Me insulta|"Ana"/);
	});

	test('they are erased six months after the last decision', () => {
		const done = file(bo);
		const open = file(bo);
		const appealed = file(bo);
		for (const id of [done, appealed]) decide(id, admin, 'warn');
		reports.appeal(db, appealed, 'reported', 'No', NOW);
		reports.cleanReports(db, NOW + 181 * DAY);
		expect(reports.allReports(db).map((r) => r.id)).toEqual([appealed, open]);
	});

	test('leaving takes the chats, and the reports that are over', () => {
		const room = say(bo, ana, 'Hola').room!;
		const done = file(bo);
		decide(done, admin, 'warn');
		const open = file(bo);
		eraseAccount(db, bo, NOW);
		expect(texts(ana, room)).toBeUndefined();
		expect(reports.allReports(db).map((r) => [r.id, r.person])).toEqual([[open, null]]);
		expect(db.pragma('foreign_key_check')).toEqual([]);
	});
});

test('open pages hear only what is for them', () => {
	const heard: string[] = [];
	const page = (name: string) => ({ tell: () => heard.push(name), close: () => {} });
	const stop = listen(1, page('one'))!;
	listen(1, page('two'));
	listen(2, page('other'));
	ring([1]);
	stop();
	ring([1, 3]);
	expect(heard).toEqual(['one', 'two', 'two']);
	for (let i = 0; i < 19; i++) listen(1, page('more'));
	expect(listen(1, page('too many'))).toBeNull();
});
