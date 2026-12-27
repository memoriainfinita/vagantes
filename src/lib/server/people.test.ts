import { beforeEach, describe, expect, test } from 'vitest';
import type { User } from './accounts.ts';
import { cityById, resolveCity } from './cities.ts';
import { openDb, type Db } from './db.ts';
import { readData, writeData } from './editing.ts';
import { insertExamples, LISBON } from './examples.ts';
import { addGuest, removeGuest, searchPeople } from './guests.ts';
import { createJam, getJam, listJams, type NewJam } from './jams.ts';
import { cleanLeft, eraseAccount, exportData } from './leaving.ts';
import { myJams } from './mine.ts';
import {
	addTrip,
	cleanTrips,
	getMusician,
	listMusicians,
	readProfile,
	tripsOf,
	writeProfile,
	type PeopleFilters
} from './musicians.ts';
import { parseLinks, parseProfile, parseTrip } from './profile-form.ts';
import * as seats from './seats.ts';
import * as venues from './venues.ts';

// Thursday, 17:40 in Lisbon.
const NOW = Date.UTC(2027, 0, 14, 17, 40);
const DAY = 86_400_000;
const PORTO = 2735943;
let db: Db;
let ids: number[];
let ana: User, bo: User;
beforeEach(() => {
	db = openDb(':memory:');
	ids = insertExamples(db, NOW);
	const city = db.prepare(`INSERT INTO city VALUES (?, ?, ?, ?, ?, ?, 'Europe/Lisbon', ?)`);
	const alias = db.prepare('INSERT INTO city_alias VALUES (?, ?)');
	for (const [id, name, region, country, lat, lon, population] of [
		[PORTO, 'Porto', 'Porto', 'PT', 41.14961, -8.61099, 249633],
		[1, 'Valencia', 'Valencia', 'ES', 39.47, -0.38, 800000],
		[2, 'Valencia', 'Carabobo', 'VE', 10.16, -68, 1400000],
		[3, 'Almada', 'Setúbal', 'PT', 38.679, -9.1569, 100000]
	] as const) {
		city.run(id, name, region, country, lat, lon, population);
		alias.run(name.toLowerCase(), id);
	}
	const person = (name: string): User => {
		const createdAt = NOW - 40 * DAY;
		const email = `${name.toLowerCase()}@example.org`;
		const id = db
			.prepare('INSERT INTO user (name, email, created_at) VALUES (?, ?, ?)')
			.run(name, email, createdAt).lastInsertRowid;
		return { id: Number(id), name, email, role: 'member', createdAt };
	};
	[ana, bo] = [person('Ana'), person('Bo')];
});
const lisbon = () => cityById(db, LISBON, 'es')!;
const people = (filters: Partial<PeopleFilters> = {}, now = NOW) =>
	listMusicians(db, lisbon(), { km: 25, passing: false, page: 1, ...filters }, 'es', 0, now).people;
const names = (filters?: Partial<PeopleFilters>, now?: number) =>
	people(filters, now)
		.map((p) => p.name)
		.sort();
const nothing = {
	cityId: null,
	level: null,
	bio: '',
	links: [],
	instruments: [],
	genres: [],
	languages: []
};
const make = (jam: Partial<NewJam> = {}) =>
	createJam(
		db,
		{
			kind: 'user',
			organizerId: ana.id,
			title: 'X',
			description: 'Privado',
			cityId: LISBON,
			area: 'Zona',
			address: 'Secreta 1',
			lat: 38.7293,
			lon: -9.1664,
			starts: '2027-01-15T20:00',
			genres: ['rock'],
			capacity: 5,
			...jam
		},
		NOW
	);
const see = (id: number, who: User | null, now = NOW) =>
	getJam(db, id, undefined, who?.id ?? null, now);
const listed = () =>
	listJams(db, lisbon(), lisbon(), { when: 'month', km: 25, order: 'date', page: 1 }, NOW).jams.map(
		(j) => j.title
	);

describe('musicians', () => {
	test('those who live there or pass by, with filters', () => {
		expect(names()).toEqual(['Aiko', 'Nuno', 'Olga', 'Sam', 'Teo']);
		expect(names({ passing: true })).toEqual(['Aiko']);
		expect(names({ instrument: 'bass' })).toEqual(['Olga']);
		expect(names({ genre: 'funk' })).toEqual(['Teo']);
		expect(names({ level: 'beginner' })).toEqual(['Nuno']);
		// Six days later her trip is over.
		expect(names({}, NOW + 7 * DAY)).not.toContain('Aiko');
	});

	test('around the city, and only with an instrument', () => {
		writeProfile(db, ana.id, 'Ana', { ...nothing, cityId: 3, instruments: ['voice'] });
		writeProfile(db, bo.id, 'Bo', { ...nothing, cityId: LISBON });
		expect(names()).toContain('Ana');
		expect(names({ km: 3 })).not.toContain('Ana');
		expect(names()).not.toContain('Bo');
		expect(people().find((p) => p.name === 'Ana')).toMatchObject({ city: 'Almada', km: 5 });
	});

	test('someone from here who comes back shows once, with the first trip to come', () => {
		writeProfile(db, ana.id, 'Ana', { ...nothing, cityId: PORTO, instruments: ['voice'] });
		const trip = { cityId: LISBON, note: '' };
		addTrip(db, ana.id, { ...trip, first: '2027-03-01', last: '2027-03-02' }, NOW);
		addTrip(db, ana.id, { ...trip, first: '2027-02-01', last: '2027-02-02' }, NOW);
		const found = people().filter((p) => p.name === 'Ana');
		expect(found.map((p) => [p.city, p.trip?.first])).toEqual([['Porto', '2027-02-01']]);
	});

	test('trips are limited and erased when they end', () => {
		const trip = { cityId: PORTO, note: '', first: '2027-01-14', last: '2027-01-15' };
		for (let i = 0; i < 5; i++) expect(addTrip(db, ana.id, trip, NOW)).toBe(true);
		expect(addTrip(db, ana.id, trip, NOW)).toBe(false);
		const count = () =>
			db.prepare('SELECT count(*) FROM trip WHERE user_id = ?').pluck().get(ana.id);
		cleanTrips(db, NOW + DAY);
		expect(count()).toBe(5);
		expect(tripsOf(db, ana.id, 'es', NOW + 2 * DAY)).toEqual([]);
		cleanTrips(db, NOW + 3 * DAY);
		expect(count()).toBe(0);
	});

	test('a profile shows only the public jams someone goes to', () => {
		const open = make();
		const secret = make({ title: 'Secreta', visibility: 'list' });
		addGuest(db, secret, bo.id, NOW);
		for (const id of [open, secret]) seats.join(db, see(id, bo)!.occurrenceId, bo.id, NOW);
		expect(getMusician(db, bo.id, 'es', 0, NOW)!.going.map((j) => j.title)).toEqual(['X']);
	});
});

describe('forms', () => {
	const values = {
		name: 'Ana',
		instruments: ['voice', 'kazoo', 'guitar'],
		genres: ['jazz'],
		languages: ['es', 'xx'],
		level: 'expert',
		city: 'porto',
		bio: ' Hola ',
		links: 'example.org/ana\n'
	};
	const context = { chosen: '', current: null, lang: 'es' as const };

	test('a profile keeps what is known', () => {
		expect(parseProfile(db, values, context)).toEqual({
			name: 'Ana',
			profile: {
				cityId: PORTO,
				level: null,
				bio: 'Hola',
				links: ['https://example.org/ana'],
				instruments: ['voice', 'guitar'],
				genres: ['jazz'],
				languages: ['es']
			}
		});
	});

	test('cities with the same name are asked about, once', () => {
		const typed = { ...values, city: 'Valencia' };
		const { problems, cities } = parseProfile(db, typed, context) as {
			problems: unknown;
			cities: { id: number }[];
		};
		expect(problems).toEqual({ city: 'which' });
		expect(cities.map((c) => c.id)).toEqual([2, 1]);
		expect(parseProfile(db, typed, { ...context, chosen: '1' }).profile?.cityId).toBe(1);
		const current = cityById(db, 1, 'es')!;
		expect(parseProfile(db, typed, { ...context, current }).profile?.cityId).toBe(1);
		// One chosen before does not stay when the name is another.
		expect(resolveCity(db, 'Porto', '1', 'es')).toMatchObject({ city: { id: PORTO } });
		expect(parseProfile(db, { ...values, city: 'Nowhere' }, context).problems).toEqual({
			city: 'city'
		});
	});

	test('links are web pages', () => {
		expect(parseLinks('')).toEqual([]);
		expect(parseLinks('http://example.org\nexample.org/a')).toEqual([
			'http://example.org/',
			'https://example.org/a'
		]);
		for (const bad of [
			'javascript:alert(1)',
			'data:text/html,x',
			'example',
			'two words.org',
			'https://user:pass@example.org',
			Array.from({ length: 6 }, (_, i) => `example.org/${i}`).join('\n')
		])
			expect(parseLinks(bad), bad).toBeNull();
	});

	test('dates of a trip', () => {
		const trip = { tripCity: 'Porto', first: '2027-01-10', last: '2027-01-20', note: 'x' };
		const check = (change: object) =>
			parseTrip(db, { ...trip, ...change }, { chosen: '', lang: 'es' }, NOW).problems;
		expect(check({})).toBeUndefined();
		expect(check({ last: '2027-01-13' })).toEqual({ last: 'past' });
		expect(check({ first: '2027-01-21' })).toEqual({ last: 'order' });
		expect(check({ first: '', last: '2029-01-01' })).toEqual({ first: 'date', last: 'farAhead' });
		expect(check({ tripCity: '' })).toEqual({ tripCity: 'city' });
	});
});

describe('jams for chosen people', () => {
	test('do not exist for the rest', () => {
		const id = make({ visibility: 'list' });
		expect(listed()).not.toContain('X');
		expect(see(id, null)).toBeUndefined();
		expect(see(id, bo)).toBeUndefined();
		expect(see(id, ana)).toMatchObject({ private: true, guests: [] });
		addGuest(db, id, bo.id, NOW);
		expect(see(id, bo)).toMatchObject({ invited: true, address: 'Secreta 1', guests: [] });
		expect(see(id, ana)!.guests).toEqual([{ id: bo.id, name: 'Bo' }]);
		expect(myJams(db, bo.id, 'es', NOW).map((j) => [j.title, j.part])).toEqual([['X', 'invited']]);
		seats.join(db, see(id, bo)!.occurrenceId, bo.id, NOW);
		expect(see(id, ana)!.taken).toBe(2);
		removeGuest(db, id, bo.id, NOW);
		expect(see(id, bo)).toBeUndefined();
		expect(see(id, ana)!.taken).toBe(1);
		expect(myJams(db, bo.id, 'es', NOW)).toEqual([]);
	});

	test('one that stops being public keeps those who go, and hides from those who saved it', () => {
		const id = make();
		seats.join(db, see(id, bo)!.occurrenceId, bo.id, NOW);
		const teo = db.prepare(`SELECT id FROM user WHERE name = 'Teo'`).pluck().get() as number;
		seats.setSaved(db, id, teo, true, NOW);
		expect(writeData(db, id, { ...readData(db, id), visibility: 'list' }, NOW)).toEqual([
			'visibility'
		]);
		expect(see(id, bo)).toMatchObject({ role: 'approved' });
		expect(getJam(db, id, undefined, teo, NOW)).toBeUndefined();
		expect(myJams(db, teo, 'es', NOW).map((j) => j.title)).not.toContain('X');
	});

	test('nobody is added to a public one, and names are found without accents', () => {
		expect(addGuest(db, make(), bo.id, NOW)).toBe(false);
		const id = make({ visibility: 'list' });
		const find = (q: string) => searchPeople(db, q, ana.id, id).map((p) => p.name);
		expect(find('OLG')).toEqual(['Olga']);
		expect(find('l')).toEqual([]);
		expect(find('lga')).toEqual([]);
		// Without a profile, only if they have played together.
		expect(find('bo')).toEqual([]);
		const open = make();
		seats.join(db, see(open, bo)!.occurrenceId, bo.id, NOW);
		expect(find('bó')).toEqual(['Bo']);
		addGuest(db, id, bo.id, NOW);
		expect(find('bo')).toEqual([]);
	});
});

describe('leaving', () => {
	test('the export has what is theirs and nothing of others', () => {
		const id = make();
		seats.join(db, see(id, bo)!.occurrenceId, bo.id, NOW);
		const mine = JSON.stringify(exportData(db, ana));
		expect(mine).toContain('Secreta 1');
		expect(mine).not.toContain('Bo');
		const theirs = JSON.stringify(exportData(db, bo));
		expect(theirs).toContain('bo@example.org');
		expect(theirs).not.toMatch(/Secreta|ana@/);
	});

	test('erasing leaves no trace of the person', () => {
		const alone = make({ title: 'Sola' });
		const shared = make({ recurrence: 'weekly', visibility: 'list' });
		addGuest(db, shared, bo.id, NOW);
		seats.join(db, see(shared, bo)!.occurrenceId, bo.id, NOW);
		writeProfile(db, ana.id, 'Ana', { ...nothing, cityId: LISBON, instruments: ['voice'] });
		addTrip(db, ana.id, { cityId: PORTO, first: '2027-01-14', last: '2027-01-15', note: '' }, NOW);
		venues.correct(db, ids[5], ana, { ...readData(db, ids[5]), title: 'Rock' }, NOW);
		eraseAccount(db, ana, NOW);

		expect(see(alone, bo)).toBeUndefined();
		expect(see(shared, bo)).toMatchObject({
			cancelled: true,
			ended: true,
			role: 'approved',
			address: '',
			description: '',
			people: { organizer: null }
		});
		expect(venues.history(db, ids[5])[0]).toMatchObject({ who: null, fields: ['title'] });
		const tables = db
			.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'jam_geo%'`)
			.pluck()
			.all() as string[];
		expect(tables.length).toBeGreaterThan(15);
		for (const table of tables) {
			const rows = JSON.stringify(db.prepare(`SELECT * FROM ${table}`).all());
			expect(rows, table).not.toMatch(/Ana|ana@example|Secreta|Privado|38\.7293/);
		}
		expect(db.pragma('foreign_key_check')).toEqual([]);

		cleanLeft(db, NOW);
		expect(see(shared, bo)).toBeDefined();
		cleanLeft(db, NOW + 60 * DAY);
		expect(see(shared, bo)).toBeUndefined();
	});

	test('two people who leave share the same empty owner, that is nobody', () => {
		for (const [who, other] of [
			[ana, bo],
			[bo, ana]
		]) {
			const id = make({ organizerId: who.id });
			const teo = db.prepare(`SELECT id FROM user WHERE name = 'Teo'`).pluck().get() as number;
			seats.join(db, see(id, other)!.occurrenceId, teo, NOW);
		}
		eraseAccount(db, ana, NOW);
		eraseAccount(db, bo, NOW);
		const nobody = db.prepare(`SELECT id FROM user WHERE name = ''`).pluck().all() as number[];
		expect(nobody).toHaveLength(1);
		expect(getMusician(db, nobody[0], 'es', 0, NOW)).toBeUndefined();
		expect(readProfile(db, nobody[0]).instruments).toEqual([]);
	});
});
