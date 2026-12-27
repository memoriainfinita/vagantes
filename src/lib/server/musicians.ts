import { boxesAround, kmBetween, type Point } from '#lib/grid.ts';
import type { Genre, Instrument, Lang, Level } from '#lib/keys.ts';
import { MAX_TRIPS } from '#lib/profile-form.ts';
import type { Db } from './db.ts';
import { cityById, type City } from './cities.ts';
import { localNow } from './dates.ts';
import { PAGE_SIZE, type Person } from './jams.ts';

export interface Profile {
	cityId: number | null;
	level: Level | null;
	bio: string;
	links: string[];
	instruments: Instrument[];
	genres: Genre[];
	languages: string[];
}
export interface Trip {
	id: number;
	cityId: number;
	city: string;
	first: string;
	last: string;
	note: string;
}
/** What is shown of someone in a list. */
export interface MusicianCard extends Person {
	instruments: Instrument[];
	genres: Genre[];
	level: Level | null;
	bio: string;
	/** Null without a city, or when it is the one of the list. */
	city: string | null;
	km: number | null;
	trip: Trip | null;
}

const NOTHING: Profile = {
	cityId: null,
	level: null,
	bio: '',
	links: [],
	instruments: [],
	genres: [],
	languages: []
};

export function readProfile(db: Db, userId: number): Profile {
	const row = db
		.prepare<[number], { cityId: number | null; level: Level | null; bio: string; links: string }>(
			'SELECT city_id AS cityId, level, bio, links FROM profile WHERE user_id = ?'
		)
		.get(userId);
	if (!row) return NOTHING;
	const tags = { instrument: [] as string[], genre: [] as string[], language: [] as string[] };
	const rows = db
		.prepare<[number], { kind: keyof typeof tags; key: string }>(
			'SELECT kind, key FROM user_tag WHERE user_id = ? ORDER BY position'
		)
		.all(userId);
	for (const { kind, key } of rows) tags[kind].push(key);
	return {
		...row,
		links: JSON.parse(row.links) as string[],
		instruments: tags.instrument as Instrument[],
		genres: tags.genre as Genre[],
		languages: tags.language
	};
}

export const writeProfile = (db: Db, userId: number, name: string, profile: Profile) =>
	db
		.transaction(() => {
			db.prepare('UPDATE user SET name = ? WHERE id = ?').run(name, userId);
			db.prepare(
				`INSERT INTO profile VALUES (?, ?, ?, ?, ?) ON CONFLICT (user_id) DO UPDATE
				SET city_id = excluded.city_id, level = excluded.level, bio = excluded.bio, links = excluded.links`
			).run(userId, profile.cityId, profile.level, profile.bio, JSON.stringify(profile.links));
			db.prepare('DELETE FROM user_tag WHERE user_id = ?').run(userId);
			const tag = db.prepare('INSERT INTO user_tag VALUES (?, ?, ?, ?)');
			profile.instruments.forEach((key, i) => tag.run(userId, 'instrument', key, i));
			profile.genres.forEach((key, i) => tag.run(userId, 'genre', key, i));
			profile.languages.forEach((key, i) => tag.run(userId, 'language', key, i));
		})
		.immediate();

/** Their trips that have not ended, by the day of each city. */
export const tripsOf = (db: Db, userId: number, lang: Lang, now = Date.now()): Trip[] =>
	db
		.prepare<[string, number], Trip & { tz: string }>(
			`SELECT trip.id, trip.city_id AS cityId, coalesce(n.name, c.name) AS city,
				first_day AS first, last_day AS last, note, c.tz
			FROM trip JOIN city c ON c.id = trip.city_id
				LEFT JOIN city_name n ON n.city_id = c.id AND n.lang = ?
			WHERE user_id = ? ORDER BY first_day, trip.id`
		)
		.all(lang, userId)
		.filter((trip) => trip.last >= localNow(trip.tz, now).slice(0, 10))
		.map(({ id, cityId, city, first, last, note }) => ({ id, cityId, city, first, last, note }));

/** False when they already have as many as they can. */
export const addTrip = (
	db: Db,
	userId: number,
	trip: Omit<Trip, 'id' | 'city'>,
	now = Date.now()
): boolean =>
	db
		.transaction(() => {
			if (tripsOf(db, userId, 'en', now).length >= MAX_TRIPS) return false;
			db.prepare(
				'INSERT INTO trip (user_id, city_id, first_day, last_day, note) VALUES (?, ?, ?, ?, ?)'
			).run(userId, trip.cityId, trip.first, trip.last, trip.note);
			return true;
		})
		.immediate();

export const removeTrip = (db: Db, userId: number, id: number) =>
	db.prepare('DELETE FROM trip WHERE user_id = ? AND id = ?').run(userId, id);

/** Erases the trips that ended. A day of margin covers every time zone. */
export const cleanTrips = (db: Db, now = Date.now()) =>
	db
		.prepare('DELETE FROM trip WHERE last_day < ?')
		.run(new Date(now - 86_400_000).toISOString().slice(0, 10));

export interface PeopleFilters {
	km: number;
	instrument?: Instrument;
	genre?: Genre;
	level?: Level;
	/** Only those passing by. */
	passing: boolean;
	page: number;
}

/**
 * Musicians who live around a city or are passing by. Whoever has no instrument in their
 * profile is not listed: it is how someone stays out.
 */
export function listMusicians(
	db: Db,
	city: City,
	filters: PeopleFilters,
	lang: Lang,
	viewer: number,
	now = Date.now()
): { people: MusicianCard[]; total: number; pages: number } {
	const today = localNow(city.tz, now).slice(0, 10);
	const conditions = [
		`EXISTS (SELECT 1 FROM user_tag t WHERE t.user_id = p.user_id AND t.kind = 'instrument')`,
		'p.user_id NOT IN (SELECT id FROM user WHERE suspended_by IS NOT NULL)',
		// Neither those they blocked nor those who blocked them.
		'p.user_id NOT IN (SELECT other_id FROM block WHERE user_id = ?)',
		'p.user_id NOT IN (SELECT user_id FROM block WHERE other_id = ?)'
	];
	const values: unknown[] = [viewer, viewer];
	const wanted = { instrument: filters.instrument, genre: filters.genre };
	for (const [kind, key] of Object.entries(wanted))
		if (key) {
			conditions.push(
				`EXISTS (SELECT 1 FROM user_tag t WHERE t.user_id = p.user_id AND t.kind = ? AND t.key = ?)`
			);
			values.push(kind, key);
		}
	if (filters.level) {
		conditions.push('p.level = ?');
		values.push(filters.level);
	}
	const where = conditions.join(' AND ');
	const box = 'c.lat BETWEEN ? AND ? AND c.lon BETWEEN ? AND ?';
	type Found = Point & { id: number; trip: number | null };
	const living = db.prepare<unknown[], Found>(
		`SELECT p.user_id AS id, NULL AS trip, c.lat, c.lon FROM profile p JOIN city c ON c.id = p.city_id
		WHERE ${box} AND ${where}`
	);
	const passing = db.prepare<unknown[], Found>(
		`SELECT p.user_id AS id, trip.id AS trip, c.lat, c.lon
		FROM trip JOIN profile p ON p.user_id = trip.user_id JOIN city c ON c.id = trip.city_id
		WHERE ${box} AND trip.last_day >= ? AND ${where} ORDER BY trip.first_day DESC, trip.id`
	);
	const found = new Map<number, { id: number; trip: number | null; km: number }>();
	const add = (rows: Found[]) => {
		for (const { id, trip, ...at } of rows) {
			const km = kmBetween(city, at);
			if (km <= filters.km) found.set(id, { id, trip, km });
		}
	};
	const boxes = boxesAround(city, filters.km).map((b) => [b.south, b.north, b.west, b.east]);
	if (!filters.passing) for (const bounds of boxes) add(living.all(...bounds, ...values));
	// The first trip to come is added last, so it is the one shown.
	for (const bounds of boxes) add(passing.all(...bounds, today, ...values));

	const sorted = [...found.values()].sort((a, b) => a.km - b.km || b.id - a.id);
	const start = (filters.page - 1) * PAGE_SIZE;
	const nameOf = db.prepare<[number], { name: string }>('SELECT name FROM user WHERE id = ?');
	const people = sorted.slice(start, start + PAGE_SIZE).map(({ id, trip, km }): MusicianCard => {
		const { cityId, instruments, genres, level, bio } = readProfile(db, id);
		return {
			id,
			name: nameOf.get(id)!.name,
			instruments,
			genres,
			level,
			bio,
			city:
				cityId === null || cityId === city.id ? null : (cityById(db, cityId, lang)?.name ?? null),
			km: Math.round(km),
			trip: trip === null ? null : (tripsOf(db, id, lang, now).find((t) => t.id === trip) ?? null)
		};
	});
	return { people, total: sorted.length, pages: Math.ceil(sorted.length / PAGE_SIZE) };
}

export interface Musician extends Person {
	/** By whoever looks. */
	blocked: boolean;
	profile: Profile;
	city: City | null;
	trips: Trip[];
	/** Public jams they go to. */
	going: { id: number; title: string; seriesDate: string; recurrence: string | null }[];
}
export function getMusician(
	db: Db,
	id: number,
	lang: Lang,
	viewer: number,
	now = Date.now()
): Musician | undefined {
	const person = db
		.prepare<unknown[], Person & { blocked: number }>(
			`SELECT id, name, EXISTS (SELECT 1 FROM block WHERE user_id = @viewer AND other_id = @id) AS blocked
			FROM user WHERE id = @id AND name <> '' AND suspended_by IS NULL
				AND NOT EXISTS (SELECT 1 FROM block WHERE user_id = @id AND other_id = @viewer)`
		)
		.get({ id, viewer });
	if (!person) return undefined;
	const profile = readProfile(db, id);
	return {
		id: person.id,
		name: person.name,
		blocked: person.blocked === 1,
		profile,
		city: profile.cityId === null ? null : (cityById(db, profile.cityId, lang) ?? null),
		trips: tripsOf(db, id, lang, now),
		going: db
			.prepare<[number, number], Musician['going'][number]>(
				`SELECT jam.id, title, min(series_date) AS seriesDate, recurrence
				FROM seat JOIN occurrence o ON o.id = occurrence_id JOIN jam ON jam.id = jam_id
				WHERE user_id = ? AND status = 'approved' AND o.ends_at > ? AND o.cancelled = 0 AND visibility = 'public' AND removed_by IS NULL
				GROUP BY jam.id ORDER BY min(o.starts_at) LIMIT 10`
			)
			.all(id, now)
	};
}
