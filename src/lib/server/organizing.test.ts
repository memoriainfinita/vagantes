import { beforeEach, describe, expect, test } from 'vitest';
import { emptyValues, type JamValues } from '#lib/jam-form.ts';
import type { Role, User } from './accounts.ts';
import { openDb, type Db } from './db.ts';
import { cancelAll, readData, shownStart, writeData, writeDate } from './editing.ts';
import { insertExamples, LISBON } from './examples.ts';
import { parseJam, toValues } from './jam-form.ts';
import { createJam, extendRecurring, getJam, listJams, mergedInto, type NewJam } from './jams.ts';
import { myJams } from './mine.ts';
import * as seats from './seats.ts';
import * as venues from './venues.ts';

// Thursday, 17:40 in Lisbon.
const NOW = Date.UTC(2027, 0, 14, 17, 40);
const DAY = 86_400_000;
const lisbon = { lat: 38.72509, lon: -9.1498, tz: 'Europe/Lisbon' };
let db: Db;
let ids: number[];
let ana: User, bo: User, cy: User, fresh: User;
beforeEach(() => {
	db = openDb(':memory:');
	ids = insertExamples(db, NOW);
	const person = (name: string, age = 40, role: Role = 'member'): User => {
		const createdAt = NOW - age * DAY;
		const email = `${name}@example.org`;
		const id = db
			.prepare('INSERT INTO user (name, email, role, created_at) VALUES (?, ?, ?, ?)')
			.run(name, email, role, createdAt).lastInsertRowid;
		return { id: Number(id), name, email, role, createdAt };
	};
	[ana, bo, cy, fresh] = [person('ana'), person('bo'), person('cy'), person('fresh', 2)];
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
			address: 'Secreta 1',
			lat: 38.7171,
			lon: -9.1664,
			starts: '2027-01-15T20:00',
			genres: ['rock'],
			capacity: 3,
			approval: true,
			...jam
		},
		NOW
	);
const see = (id: number, who: User | null = null, date?: string, now = NOW) =>
	getJam(db, id, date, who?.id ?? null, now)!;
const at = (id: number, date?: string) => see(id, ana, date).occurrenceId;
const titles = (now = NOW) =>
	listJams(db, lisbon, lisbon, { when: 'month', km: 25, order: 'date', page: 1 }, now).jams.map(
		(j) => j.title
	);

describe('seats', () => {
	test('asking, being approved and seeing the address', () => {
		const id = make();
		expect(seats.join(db, at(id), bo.id, NOW)).toBe('requested');
		expect(see(id, bo)).toMatchObject({ role: 'requested', address: null, requests: [], taken: 1 });
		expect(see(id, ana)).toMatchObject({ role: 'organizer', address: 'Secreta 1' });
		expect(see(id, ana).requests).toEqual([{ id: bo.id, name: 'bo' }]);
		expect(seats.approve(db, at(id), bo.id)).toBe('approved');
		expect(see(id, bo)).toMatchObject({ role: 'approved', address: 'Secreta 1', taken: 2 });
		expect(see(id, cy)).toMatchObject({ role: null, address: null });
		expect(see(id, cy).people).toEqual({
			organizer: { id: ana.id, name: 'ana' },
			going: [{ id: bo.id, name: 'bo' }]
		});
		expect(see(id).people).toBeNull();
		expect(seats.leave(db, at(id), bo.id)).toBe(true);
		expect(see(id, bo)).toMatchObject({ role: null, address: null });
	});

	test('no more than there are', () => {
		const open = make({ approval: false, capacity: 2 });
		expect(seats.join(db, at(open), bo.id, NOW)).toBe('approved');
		expect(seats.join(db, at(open), cy.id, NOW)).toBe('full');
		const id = make({ capacity: 2 });
		seats.join(db, at(id), bo.id, NOW);
		seats.join(db, at(id), cy.id, NOW);
		expect(seats.approve(db, at(id), bo.id)).toBe('approved');
		expect(seats.approve(db, at(id), cy.id)).toBe('full');
	});

	test('whoever was approved once does not ask again', () => {
		const id = make({ recurrence: 'weekly' });
		seats.join(db, at(id, '2027-01-15'), bo.id, NOW);
		seats.approve(db, at(id, '2027-01-15'), bo.id);
		expect(seats.join(db, at(id, '2027-01-22'), bo.id, NOW)).toBe('approved');
		expect(seats.join(db, at(id, '2027-01-22'), cy.id, NOW)).toBe('requested');
		// Unless the seat is taken back, which covers all the dates to come.
		seats.decline(db, at(id, '2027-01-15'), bo.id, NOW);
		expect(see(id, bo, '2027-01-22')).toMatchObject({ role: 'declined', address: null });
		expect(seats.join(db, at(id, '2027-01-22'), bo.id, NOW)).toBe('closed');
		expect(seats.join(db, at(id, '2027-01-29'), bo.id, NOW)).toBe('requested');
	});

	test('a request turned down cannot be repeated or withdrawn', () => {
		const id = make();
		seats.join(db, at(id), bo.id, NOW);
		seats.decline(db, at(id), bo.id, NOW);
		expect(seats.leave(db, at(id), bo.id)).toBe(false);
		expect(seats.join(db, at(id), bo.id, NOW)).toBe('closed');
	});

	test('not in what has ended, was cancelled or has no seats, and whoever organises stays', () => {
		const id = make();
		expect(seats.join(db, at(id), bo.id, NOW + 3 * DAY)).toBe('closed');
		expect(seats.leave(db, at(id), ana.id)).toBe(false);
		seats.decline(db, at(id), ana.id, NOW);
		expect(see(id, ana).taken).toBe(1);
		cancelAll(db, id, NOW);
		expect(seats.join(db, at(id), bo.id, NOW)).toBe('closed');
		expect(seats.join(db, at(ids[1]), bo.id, NOW)).toBe('closed');
	});
});

describe('changing a jam', () => {
	const go = (id: number, date?: string) => {
		seats.join(db, at(id, date), bo.id, NOW);
		seats.approve(db, at(id, date), bo.id);
	};
	const change = (id: number, data: Partial<ReturnType<typeof readData>>) =>
		writeData(db, id, { ...readData(db, id), ...data }, NOW);

	test('its only date moves with the people who go', () => {
		const id = make();
		go(id);
		expect(change(id, { starts: '2027-01-17T19:00', endTime: '21:00' })).toEqual(['schedule']);
		expect(see(id, bo)).toMatchObject({
			starts: '2027-01-17T19:00',
			ends: '2027-01-17T21:00',
			role: 'approved',
			taken: 2
		});
	});

	test('another time for a series leaves alone the dates changed by themselves', () => {
		const id = make({ recurrence: 'weekly' });
		go(id, '2027-01-22');
		writeDate(db, at(id, '2027-01-29'), {
			starts: '2027-01-30T12:00',
			ends: null,
			cancelled: false
		});
		change(id, { starts: '2027-01-15T21:30' });
		expect(see(id, bo, '2027-01-22')).toMatchObject({
			starts: '2027-01-22T21:30',
			role: 'approved'
		});
		expect(see(id, bo, '2027-01-29').starts).toBe('2027-01-30T12:00');
	});

	test('another weekday cancels the dates that had people and removes the rest', () => {
		const id = make({ recurrence: 'weekly' });
		go(id, '2027-01-22');
		change(id, { starts: '2027-01-16T20:00' });
		expect(see(id, bo, '2027-01-22').cancelled).toBe(true);
		expect(see(id, bo, '2027-01-15')).toBeUndefined();
		expect(see(id, bo).starts).toBe('2027-01-16T20:00');
		expect(see(id, bo).otherDates[0]).toBe('2027-01-23');
	});

	test('going back to the weekday it had brings back the dates with people', () => {
		const id = make({ recurrence: 'weekly' });
		go(id, '2027-01-22');
		go(id, '2027-01-29');
		// This one was cancelled by hand, so it stays.
		writeDate(db, at(id, '2027-01-29'), { ...see(id, ana, '2027-01-29'), cancelled: true }, NOW);
		change(id, { starts: '2027-01-16T20:00' });
		change(id, { starts: '2027-01-15T21:00' });
		expect(see(id, bo, '2027-01-22')).toMatchObject({
			cancelled: false,
			role: 'approved',
			starts: '2027-01-22T21:00'
		});
		expect(see(id, bo, '2027-01-29').cancelled).toBe(true);
		expect(see(id, bo, '2027-01-16')).toBeUndefined();
	});

	test('fewer seats than people is not possible', () => {
		const id = make();
		go(id);
		seats.join(db, at(id), cy.id, NOW);
		seats.approve(db, at(id), cy.id);
		expect(change(id, { capacity: 2 })).toBeNull();
		expect(change(id, { capacity: 4 })).toEqual(['capacity']);
	});

	test('asking for approval hides the exact point', () => {
		const id = make({ approval: false });
		expect(see(id)).toMatchObject({ lat: 38.7171, address: 'Secreta 1' });
		change(id, { approval: true });
		expect(see(id).lat).not.toBe(38.7171);
		expect(see(id).address).toBeNull();
	});

	test('cancelled as a whole it leaves the listing, and no more dates come', async () => {
		const id = make({ recurrence: 'weekly' });
		expect(titles()).toContain('X');
		cancelAll(db, id, NOW);
		await extendRecurring(db, NOW + 30 * DAY);
		expect(titles()).not.toContain('X');
		expect(see(id)).toMatchObject({ cancelled: true, ended: true, otherDates: [] });
	});
});

describe('the form', () => {
	const values = (v: Partial<JamValues> = {}): JamValues => ({
		...emptyValues('2027-01-14'),
		title: ' Mi jam ',
		genres: ['funk'],
		area: 'Graça',
		address: 'Calle 1',
		point: '38.7165, -9.1306',
		...v
	});
	const context = { kind: 'user' as const, city: lisbon };
	const problems = (v: Partial<JamValues>, kind: 'user' | 'venue' = 'user') =>
		parseJam(values(v), { ...context, kind }, NOW).problems;

	test('says what is wrong', () => {
		expect(problems({})).toBeUndefined();
		expect(problems({ title: ' ', area: '', address: '', genres: ['polka'] })).toEqual({
			title: 'missing',
			area: 'missing',
			address: 'missing',
			genres: 'genres'
		});
		expect(problems({ day: '2027-02-30' })).toEqual({ day: 'date' });
		expect(problems({ time: '25:00' })).toEqual({ time: 'date' });
		expect(problems({ day: '2027-01-13' })).toEqual({ day: 'past' });
		expect(problems({ day: '2029-01-13' })).toEqual({ day: 'farAhead' });
		expect(problems({ point: '' })).toEqual({ point: 'point' });
		expect(problems({ point: '40.4168, -3.7038' })).toEqual({ point: 'farAway' });
		for (const capacity of ['1', '41', '2.5', 'x'])
			expect(problems({ capacity })).toEqual({ capacity: 'capacity' });
		expect(problems({ capacity: 'x', unlimited: true })).toBeUndefined();
	});

	test('one that starts now needs an end', () => {
		expect(problems({ when: 'now' })).toEqual({ end: 'needsEnd' });
		expect(parseJam(values({ when: 'now', end: '19:00' }), context, NOW).data).toMatchObject({
			starts: '2027-01-14T17:40',
			endTime: '19:00',
			recurrence: null
		});
	});

	test('a venue jam has no seats and its address is public', () => {
		const { data } = parseJam(values({ approval: true }), { ...context, kind: 'venue' }, NOW);
		expect(data).toMatchObject({ capacity: null, approval: false, title: 'Mi jam' });
	});

	test('saving a series without touching anything changes nothing', () => {
		// The fifth week falls on the fourth in February: counting from there would move the rest.
		const id = make({ recurrence: 'monthly', starts: '2027-01-29T20:00', lat: 38.71712345 });
		const later = NOW + 20 * DAY;
		const data = readData(db, id);
		const starts = shownStart(db, id, data, later);
		expect(starts).toBe('2027-02-26T20:00');
		const parsed = parseJam(
			toValues(data, starts),
			{ ...context, current: { data, starts } },
			later
		);
		expect(writeData(db, id, parsed.data!, later)).toEqual([]);
	});
});

describe('venue jams', () => {
	const blues = () => ids[5];
	const confirmed = () => see(blues()).confirmedAt;

	test('confirming and correcting renew them', () => {
		venues.confirm(db, blues(), NOW);
		expect(confirmed()).toBe(NOW);
		venues.correct(db, blues(), bo, { ...readData(db, blues()), title: 'Rock' }, NOW + DAY);
		expect(confirmed()).toBe(NOW + DAY);
		expect(venues.history(db, blues())[0]).toMatchObject({ who: 'bo', fields: ['title'] });
	});

	test('three doubts hide one, those of new accounts only show', () => {
		venues.confirm(db, blues(), NOW);
		venues.doubt(db, blues(), fresh, NOW);
		expect(see(blues())).toMatchObject({ doubted: true, hidden: false });
		for (const who of [ana, ana, ana, bo]) venues.doubt(db, blues(), who, NOW);
		expect(see(blues()).hidden).toBe(false);
		venues.doubt(db, blues(), cy, NOW);
		expect(see(blues()).hidden).toBe(true);
		venues.confirm(db, blues(), NOW);
		expect(see(blues())).toMatchObject({ doubted: false, hidden: false });
	});

	test('any change can be undone, and undoing it too', () => {
		const original = readData(db, blues());
		venues.correct(db, blues(), bo, { ...original, title: 'Uno', genres: ['rock'] }, NOW);
		venues.correct(db, blues(), bo, { ...readData(db, blues()), title: 'Dos' }, NOW);
		const [, first] = venues.history(db, blues());
		venues.undo(db, blues(), first.id, ana, NOW);
		expect(readData(db, blues())).toEqual(original);
		venues.undo(db, blues(), venues.history(db, blues())[0].id, ana, NOW);
		expect(readData(db, blues())).toMatchObject({ title: 'Dos', genres: ['rock'] });
	});

	test('one date can be cancelled and brought back', () => {
		const { occurrenceId, seriesDate, starts, ends } = see(blues());
		venues.correctDate(db, blues(), occurrenceId, bo, { starts, ends, cancelled: true }, NOW);
		expect(see(blues(), null, seriesDate).cancelled).toBe(true);
		const [change] = venues.history(db, blues());
		expect(change).toMatchObject({ kind: 'date', date: seriesDate });
		venues.undo(db, blues(), change.id, ana, NOW);
		expect(see(blues(), null, seriesDate)).toMatchObject({ cancelled: false, starts });
	});

	test('two entries of the same one are joined and separated', () => {
		const { lat, lon } = readData(db, blues());
		const twin = make({
			kind: 'venue',
			organizerId: undefined,
			approval: false,
			capacity: undefined,
			lat,
			lon,
			title: 'Gemela'
		});
		expect(venues.similarTo(db, { lat, lon }, blues()).map((s) => s.title)).toEqual(['Gemela']);
		expect(venues.merge(db, blues(), twin, fresh, NOW)).toBe(false);
		expect(venues.merge(db, blues(), ids[1], bo, NOW)).toBe(false);
		expect(venues.merge(db, blues(), twin, bo, NOW)).toBe(true);
		expect(titles()).not.toContain('Gemela');
		expect(mergedInto(db, twin)).toBe(blues());
		expect(mergedInto(db, blues())).toBeUndefined();
		venues.undo(db, blues(), venues.history(db, blues())[0].id, ana, NOW);
		expect(titles()).toContain('Gemela');
		expect(mergedInto(db, twin)).toBeUndefined();
		const separation = venues.history(db, blues())[0].id;
		venues.undo(db, blues(), separation, fresh, NOW);
		expect(mergedInto(db, twin)).toBeUndefined();
		venues.undo(db, blues(), separation, ana, NOW);
		expect(mergedInto(db, twin)).toBe(blues());
	});
});

test('limits of new accounts', () => {
	const jam: Omit<NewJam, 'organizerId'> = {
		kind: 'user',
		title: 'N',
		cityId: LISBON,
		area: 'Z',
		address: 'C',
		lat: 38.7,
		lon: -9.1,
		starts: '2027-01-15T20:00',
		genres: ['rock']
	};
	const venue = { ...jam, kind: 'venue' as const };
	const made = [1, 2, 3].map(() => venues.publish(db, fresh, jam, NOW));
	expect(made.every((id) => typeof id === 'number')).toBe(true);
	expect(venues.publish(db, fresh, jam, NOW)).toBe('limit');
	cancelAll(db, made[0] as number, NOW);
	expect(venues.publish(db, fresh, jam, NOW)).toBeTypeOf('number');
	for (let i = 0; i < 3; i++) expect(venues.publish(db, fresh, venue, NOW)).toBeTypeOf('number');
	expect(venues.publish(db, fresh, venue, NOW)).toBe('limit');
	expect(venues.publish(db, fresh, venue, NOW + 8 * DAY)).toBeTypeOf('number');
	for (let i = 0; i < 5; i++) expect(venues.publish(db, bo, venue, NOW)).toBeTypeOf('number');
});

test('my jams, in every city', () => {
	const id = make({ recurrence: 'weekly' });
	seats.join(db, at(id, '2027-01-22'), bo.id, NOW);
	seats.setSaved(db, ids[1], bo.id, true, NOW);
	seats.setSaved(db, ids[1], bo.id, true, NOW);
	const mine = myJams(db, bo.id, 'es', NOW);
	expect(mine.map((j) => [j.title, j.part, j.seriesDate, j.city])).toEqual([
		['Jazz en el Sótano', 'saved', '2027-01-15', 'Lisboa'],
		['X', 'requested', '2027-01-22', 'Lisboa']
	]);
	expect(JSON.stringify(mine)).not.toMatch(/Secreta|38\.7171/);
	// Of a series of their own, the next date and the one that waits for an answer.
	expect(myJams(db, ana.id, 'es', NOW).map((j) => [j.seriesDate, j.waiting])).toEqual([
		['2027-01-15', 0],
		['2027-01-22', 1]
	]);
	seats.setSaved(db, ids[1], bo.id, false, NOW);
	expect(myJams(db, bo.id, 'es', NOW)).toHaveLength(1);
});
