import { beforeEach, expect, test } from 'vitest';
import { openDb, type Db } from './db.ts';
import { cityById, idFromSlug, searchCities } from './cities.ts';
import { insertExamples, LISBON } from './examples.ts';
import { createJam, extendRecurring, getJam, listJams, type Filters, type NewJam } from './jams.ts';

// Thursday, 17:40 in Lisbon.
const NOW = Date.UTC(2027, 0, 14, 17, 40);
const DAY = 86_400_000;
const week: Filters = { when: 'week', km: 25, order: 'date', page: 1 };
const lisbon = { lat: 38.72509, lon: -9.1498, tz: 'Europe/Lisbon' };
let db: Db;
let ids: number[];
beforeEach(() => {
	db = openDb(':memory:');
	ids = insertExamples(db, NOW);
});
const list = (f: Partial<Filters> = {}, now = NOW) =>
	listJams(db, lisbon, lisbon, { ...week, ...f }, now);
const titles = (f: Partial<Filters> = {}, now = NOW) => list(f, now).jams.map((j) => j.title);
const base: NewJam = {
	kind: 'user',
	organizerId: 1,
	title: 'X',
	cityId: LISBON,
	area: 'A',
	address: 'Secreta 1',
	lat: 38.7171,
	lon: -9.1664,
	starts: '2027-01-15T20:00',
	genres: ['rock']
};

test('listing by date', () => {
	expect(titles()).toEqual([
		'Trío busca batería',
		'Bossa y lo que salga',
		'Jazz en el Sótano',
		'Folk de cocina',
		'Electrónica con cables',
		'Blues de la casa',
		'Sesión irlandesa'
	]);
	expect(list().jams[0]).toMatchObject({ now: true, taken: 3, status: 'nearlyFull' });
});

test('filters', () => {
	expect(titles({ when: 'today' })).toEqual(['Trío busca batería']);
	expect(titles({ when: 'weekend' })).toEqual([
		'Folk de cocina',
		'Electrónica con cables',
		'Blues de la casa'
	]);
	expect(titles({ genre: 'jazz' })).toEqual(['Bossa y lo que salga', 'Jazz en el Sótano']);
	expect(titles({ need: 'drums' })).toEqual(['Trío busca batería']);
	expect(titles({ level: 'beginner' })).not.toContain('Bossa y lo que salga');
	expect(titles({ km: 1 })).toEqual([]);
	const near = list({ order: 'near' }).jams.map((j) => j.km);
	expect(near).toEqual([...near].sort((a, b) => a - b));
});

test('status', () => {
	const status = Object.fromEntries(list().jams.map((j) => [j.title, j.status]));
	expect(status['Folk de cocina']).toBe('full');
	expect(status['Blues de la casa']).toBe('unconfirmed');
	expect(status['Bossa y lo que salga']).toBe('open');
});

test('nothing public carries the exact point or the address of a jam with approval', () => {
	const id = ids[2];
	const card = list().jams.find((j) => j.id === id)!;
	const detail = getJam(db, id, undefined, null, NOW)!;
	expect(detail.address).toBeNull();
	for (const text of [JSON.stringify(card), JSON.stringify(detail)]) {
		expect(text).not.toContain('Calle de ejemplo 40');
		expect(text).not.toContain('38.7171');
		expect(text).not.toContain('9.1664');
	}
	// The other kind does carry it, so the check above looks in the right place.
	expect(JSON.stringify(getJam(db, ids[0], undefined, null, NOW))).toContain('portal 14');
});

test('names of the people who go are not sent', () => {
	expect(JSON.stringify(getJam(db, ids[2], undefined, null, NOW))).not.toContain('Olga');
});

test('a jam for chosen people does not exist for anyone else', () => {
	const id = createJam(db, { ...base, visibility: 'list' }, NOW);
	expect(titles()).not.toContain('X');
	expect(getJam(db, id, undefined, null, NOW)).toBeUndefined();
	const shown = createJam(db, base, NOW);
	expect(getJam(db, shown, undefined, null, NOW)?.title).toBe('X');
});

test('venue jams leave the listing after six months or three doubts, and can still be opened', () => {
	const blues = ids[5];
	db.prepare('UPDATE jam SET confirmed_at = ? WHERE id = ?').run(NOW - 180 * DAY, blues);
	expect(titles()).not.toContain('Blues de la casa');
	expect(getJam(db, blues, undefined, null, NOW)?.hidden).toBe(true);
	db.prepare('UPDATE jam SET confirmed_at = ?, doubts = 2 WHERE id = ?').run(NOW, blues);
	expect(titles()).toContain('Blues de la casa');
	db.prepare('UPDATE jam SET doubts = 3 WHERE id = ?').run(blues);
	expect(titles()).not.toContain('Blues de la casa');
});

test('a jam past midnight is still on the board and leaves when it ends', () => {
	createJam(db, { ...base, starts: '2027-01-14T22:00', endTime: '02:00' }, NOW);
	const at = (h: number, m: number) => Date.UTC(2027, 0, 15, h, m);
	expect(titles({ when: 'today' }, at(1, 59))).toContain('X');
	expect(titles({ when: 'today' }, at(2, 0))).not.toContain('X');
});

test('each date has its own seats, and later dates are written as time passes', async () => {
	const id = createJam(db, { ...base, recurrence: 'weekly', capacity: 2 }, NOW);
	const count = () =>
		(db.prepare('SELECT count(*) n FROM occurrence WHERE jam_id = ?').get(id) as { n: number }).n;
	const before = count();
	const first = getJam(db, id, undefined, null, NOW)!;
	db.prepare(
		`INSERT INTO seat (occurrence_id, user_id, status, created_at) VALUES (?, 2, 'approved', 0)`
	).run(first.occurrenceId);
	expect(getJam(db, id, '2027-01-15', null, NOW)?.status).toBe('full');
	expect(getJam(db, id, '2027-01-22', null, NOW)).toMatchObject({ status: 'nearlyFull', taken: 1 });
	await extendRecurring(db, NOW);
	expect(count()).toBe(before);
	await extendRecurring(db, NOW + 14 * DAY);
	expect(count()).toBe(before + 2);
	// Moving one date does not write it again.
	db.prepare(
		`UPDATE occurrence SET starts = '2027-01-23T20:00' WHERE jam_id = ? AND series_date = '2027-01-22'`
	).run(id);
	await extendRecurring(db, NOW + 14 * DAY);
	expect(count()).toBe(before + 2);
});

test('cancelled date', () => {
	db.prepare('UPDATE occurrence SET cancelled = 1 WHERE jam_id = ? AND series_date = ?').run(
		ids[1],
		'2027-01-15'
	);
	expect(titles()).not.toContain('Jazz en el Sótano');
	expect(getJam(db, ids[1], '2027-01-15', null, NOW)?.cancelled).toBe(true);
	expect(getJam(db, ids[1], undefined, null, NOW)).toMatchObject({
		cancelled: false,
		starts: '2027-01-22T21:00'
	});
});

test('cities', () => {
	expect(searchCities(db, 'LISBÓ', 'es').map((c) => c.slug)).toEqual(['lisboa-2267057']);
	expect(searchCities(db, 'l', 'es')).toEqual([]);
	expect(cityById(db, LISBON, 'en')?.name).toBe('Lisbon');
	expect(idFromSlug('lisboa-2267057')).toBe(LISBON);
	expect(idFromSlug('lisboa')).toBeNaN();
});

test('more recurring jams than fit in a batch', async () => {
	for (let i = 0; i < 250; i++) createJam(db, { ...base, recurrence: 'weekly' }, NOW);
	const written = () =>
		(
			db
				.prepare(
					`SELECT count(DISTINCT jam_id) n FROM occurrence JOIN jam ON jam.id = jam_id
					WHERE title = 'X' AND series_date = '2027-04-02'`
				)
				.get() as { n: number }
		).n;
	expect(written()).toBe(0);
	await extendRecurring(db, NOW + 60 * DAY);
	expect(written()).toBe(250);
});
