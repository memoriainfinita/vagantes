import type { Cost, Equipment, Genre, Instrument, Level, Recurrence, When } from '#lib/keys.ts';
import { boxesAround, cellOf, kmBetween, type Cell, type Point } from '#lib/grid.ts';
import type { Db } from './db.ts';
import { addDays, datesOf, endOf, localNow, rangeOf, toInstant } from './dates.ts';

const DAY = 86_400_000;
export const UNCONFIRMED_AFTER = 90 * DAY;
export const HIDDEN_AFTER = 180 * DAY;
export const DOUBTS_TO_HIDE = 3;
/** Without an end time, a jam leaves the listing this long after it starts. */
const DEFAULT_LENGTH = 3 * 3_600_000;
/** How far ahead the dates of recurring jams are written. */
const DAYS_AHEAD = 45;
export const PAGE_SIZE = 60;

export type Status = 'open' | 'nearlyFull' | 'full' | 'unconfirmed';

export interface JamCard {
	id: number;
	occurrenceId: number;
	kind: 'user' | 'venue';
	title: string;
	area: string;
	/** Date that identifies it within its series, even if it was moved to another. */
	seriesDate: string;
	starts: string;
	ends: string | null;
	now: boolean;
	recurrence: Recurrence | null;
	genres: Genre[];
	needs: Instrument[];
	capacity: number | null;
	taken: number;
	status: Status;
	km: number;
	lat: number;
	lon: number;
	/** Present when only the area may be shown. */
	cell: Cell | null;
}

export interface JamDetail extends Omit<JamCard, 'km'> {
	cityId: number;
	description: string;
	level: Level | 'all';
	cost: Cost;
	languages: string[];
	equipment: Equipment[];
	/** Null when the address needs an approved seat. */
	address: string | null;
	confirmedAt: number | null;
	doubts: number;
	hidden: boolean;
	cancelled: boolean;
	past: boolean;
	otherDates: string[];
}

export interface Filters {
	when: When;
	km: number;
	genre?: Genre;
	need?: Instrument;
	level?: Level;
	order: 'date' | 'near';
	page: number;
}

interface Row {
	id: number;
	occurrenceId: number;
	kind: 'user' | 'venue';
	title: string;
	area: string;
	seriesDate: string;
	starts: string;
	ends: string | null;
	starts_at: number;
	ends_at: number;
	recurrence: Recurrence | null;
	capacity: number | null;
	approval: number;
	confirmed_at: number | null;
	public_lat: number;
	public_lon: number;
	taken: number;
}

// Never the exact point or the address: whoever adds them must check for an approved seat.
const PUBLIC_COLUMNS = `j.id, o.id AS occurrenceId, j.kind, j.title, j.area, o.series_date AS seriesDate, o.starts, o.ends, o.starts_at, o.ends_at,
	j.recurrence, j.capacity, j.approval, j.confirmed_at, j.public_lat, j.public_lon,
	(SELECT count(*) FROM seat s WHERE s.occurrence_id = o.id AND s.status = 'approved') AS taken`;

function statusOf(row: Row, now: number): Status {
	if (row.confirmed_at !== null && row.confirmed_at < now - UNCONFIRMED_AFTER) return 'unconfirmed';
	if (row.capacity === null) return 'open';
	const free = row.capacity - row.taken;
	return free <= 0 ? 'full' : free === 1 ? 'nearlyFull' : 'open';
}

function tagsOf(db: Db, id: number) {
	const tags: Record<string, string[]> = { genre: [], need: [], language: [], equipment: [] };
	const rows = db
		.prepare<[number], { kind: string; key: string }>(
			'SELECT kind, key FROM jam_tag WHERE jam_id = ? ORDER BY position'
		)
		.all(id);
	for (const { kind, key } of rows) tags[kind].push(key);
	return tags;
}

function toCard(db: Db, row: Row, now: number): Omit<JamCard, 'km'> {
	const tags = tagsOf(db, row.id);
	return {
		id: row.id,
		occurrenceId: row.occurrenceId,
		kind: row.kind,
		title: row.title,
		area: row.area,
		seriesDate: row.seriesDate,
		starts: row.starts,
		ends: row.ends,
		now: row.starts_at <= now && now < row.ends_at,
		recurrence: row.recurrence,
		genres: tags.genre as Genre[],
		needs: tags.need as Instrument[],
		capacity: row.capacity,
		taken: row.taken,
		status: statusOf(row, now),
		lat: row.public_lat,
		lon: row.public_lon,
		cell: row.approval ? cellOf(row.public_lat, row.public_lon) : null
	};
}

export function listJams(
	db: Db,
	city: Point & { tz: string },
	from: Point,
	filters: Filters,
	now = Date.now()
): { jams: JamCard[]; total: number; pages: number; today: string } {
	const today = localNow(city.tz, now).slice(0, 10);
	let [first, last] = rangeOf(filters.when, today);
	// What started yesterday and is still going belongs to today.
	if (first === today) first = addDays(today, -1);
	last = addDays(last, 1);
	const tag = `EXISTS (SELECT 1 FROM jam_tag t WHERE t.jam_id = j.id AND t.kind = ? AND t.key = ?)`;
	const conditions: string[] = [];
	const values: unknown[] = [];
	if (filters.genre) {
		conditions.push(tag);
		values.push('genre', filters.genre);
	}
	if (filters.need) {
		conditions.push(tag);
		values.push('need', filters.need);
	}
	if (filters.level) {
		conditions.push(`j.level IN ('all', ?)`);
		values.push(filters.level);
	}
	const statement = db.prepare<unknown[], { id: number; at: number; lat: number; lon: number }>(
		`SELECT o.id, o.starts_at AS at, j.public_lat AS lat, j.public_lon AS lon
		FROM jam_geo g CROSS JOIN jam j ON j.id = g.id CROSS JOIN occurrence o ON o.jam_id = j.id
		WHERE g.north >= ? AND g.south <= ? AND g.east >= ? AND g.west <= ?
			AND o.ends_at > ? AND o.starts >= ? AND o.starts < ? AND o.cancelled = 0
			AND j.visibility = 'public'
			AND (j.kind = 'user' OR (j.confirmed_at > ? AND j.doubts < ?))
			${conditions.map((c) => `AND ${c}`).join(' ')}`
	);
	const found = boxesAround(from, filters.km)
		.flatMap((b) =>
			statement.all(
				b.south,
				b.north,
				b.west,
				b.east,
				now,
				first,
				last,
				now - HIDDEN_AFTER,
				DOUBTS_TO_HIDE,
				...values
			)
		)
		.map((row) => ({ id: row.id, at: row.at, km: kmBetween(from, row) }))
		.filter((row) => row.km <= filters.km)
		.sort((a, b) =>
			filters.order === 'near'
				? a.km - b.km || a.at - b.at || a.id - b.id
				: a.at - b.at || a.km - b.km || a.id - b.id
		);
	const one = db.prepare<[number], Row>(
		`SELECT ${PUBLIC_COLUMNS} FROM occurrence o JOIN jam j ON j.id = o.jam_id WHERE o.id = ?`
	);
	const start = (filters.page - 1) * PAGE_SIZE;
	const jams = found.slice(start, start + PAGE_SIZE).map(({ id, km }) => ({
		...toCard(db, one.get(id)!, now),
		// Whole kilometres: more detail would say more than the grid does.
		km: Math.round(km)
	}));
	return { jams, total: found.length, pages: Math.ceil(found.length / PAGE_SIZE), today };
}

/** Undefined when it does not exist or the person may not know that it does. */
export function getJam(db: Db, id: number, date?: string, now = Date.now()): JamDetail | undefined {
	const row = db
		.prepare<
			[number, string | null, string | null, number, string | null, number],
			Row & {
				city_id: number;
				description: string;
				level: Level | 'all';
				cost: Cost;
				doubts: number;
				cancelled: number;
				address: string | null;
			}
		>(
			`SELECT ${PUBLIC_COLUMNS}, j.city_id, j.description, j.level, j.cost, j.doubts, o.cancelled,
				CASE WHEN j.approval = 0 THEN j.address END AS address
			FROM jam j JOIN occurrence o ON o.jam_id = j.id
			WHERE j.id = ? AND j.visibility = 'public' AND (? IS NULL OR o.series_date = ?)
			ORDER BY (o.ends_at > ? AND (o.cancelled = 0 OR ? IS NOT NULL)) DESC, abs(o.starts_at - ?) LIMIT 1`
		)
		.get(id, date ?? null, date ?? null, now, date ?? null, now);
	if (!row) return undefined;
	const tags = tagsOf(db, id);
	return {
		...toCard(db, row, now),
		cityId: row.city_id,
		description: row.description,
		level: row.level,
		cost: row.cost,
		languages: tags.language,
		equipment: tags.equipment as Equipment[],
		address: row.address,
		confirmedAt: row.confirmed_at,
		doubts: row.doubts,
		hidden:
			row.confirmed_at !== null &&
			(row.confirmed_at <= now - HIDDEN_AFTER || row.doubts >= DOUBTS_TO_HIDE),
		cancelled: row.cancelled === 1,
		past: row.ends_at <= now,
		otherDates: db
			.prepare<[number, number, number], { series_date: string }>(
				`SELECT series_date FROM occurrence WHERE jam_id = ? AND ends_at > ? AND id <> ? AND cancelled = 0
				ORDER BY starts_at LIMIT 4`
			)
			.all(id, now, row.occurrenceId)
			.map((o) => o.series_date)
	};
}

export interface NewJam {
	kind: 'user' | 'venue';
	organizerId?: number;
	title: string;
	description?: string;
	cityId: number;
	area: string;
	address: string;
	lat: number;
	lon: number;
	approval?: boolean;
	visibility?: 'public' | 'list';
	level?: Level | 'all';
	cost?: Cost;
	capacity?: number;
	/** Local date and time of the first one. */
	starts: string;
	endTime?: string;
	recurrence?: Recurrence;
	confirmedAt?: number;
	genres: Genre[];
	needs?: Instrument[];
	languages?: string[];
	equipment?: Equipment[];
}

export function createJam(db: Db, jam: NewJam, now = Date.now()): number {
	return db.transaction(() => {
		const point = jam.approval ? cellOf(jam.lat, jam.lon) : jam;
		const id = Number(
			db
				.prepare(
					`INSERT INTO jam (kind, organizer_id, title, description, city_id, area, address, lat, lon,
						public_lat, public_lon, approval, visibility, level, cost, capacity, first_start, end_time,
						recurrence, confirmed_at, created_at)
					VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
				)
				.run(
					jam.kind,
					jam.organizerId ?? null,
					jam.title,
					jam.description ?? '',
					jam.cityId,
					jam.area,
					jam.address,
					jam.lat,
					jam.lon,
					point.lat,
					point.lon,
					jam.approval ? 1 : 0,
					jam.visibility ?? 'public',
					jam.level ?? 'all',
					jam.cost ?? 'free',
					jam.capacity ?? null,
					jam.starts,
					jam.endTime ?? null,
					jam.recurrence ?? null,
					jam.kind === 'venue' ? (jam.confirmedAt ?? now) : null,
					now
				).lastInsertRowid
		);
		const tag = db.prepare('INSERT INTO jam_tag VALUES (?, ?, ?, ?)');
		const tags = {
			genre: jam.genres,
			need: jam.needs,
			language: jam.languages,
			equipment: jam.equipment
		};
		for (const [kind, keys] of Object.entries(tags))
			(keys ?? []).forEach((key, i) => tag.run(id, kind, key, i));
		writeDates(db, id, now);
		return id;
	})();
}

/** Writes the missing dates of a jam. Dates already written are left as they are. */
function writeDates(db: Db, jamId: number, now: number) {
	const jam = db
		.prepare<
			[number],
			{
				first_start: string;
				end_time: string | null;
				recurrence: Recurrence | null;
				tz: string;
				organizer_id: number | null;
			}
		>(
			`SELECT first_start, end_time, recurrence, organizer_id, c.tz FROM jam JOIN city c ON c.id = city_id WHERE jam.id = ?`
		)
		.get(jamId)!;
	const [first, time] = jam.first_start.split('T');
	const today = localNow(jam.tz, now).slice(0, 10);
	// From yesterday: one that began last night may still be going.
	const dates = jam.recurrence
		? datesOf(first, jam.recurrence, addDays(today, -1), addDays(today, DAYS_AHEAD))
		: [first];
	const insert = db.prepare(
		`INSERT INTO occurrence (jam_id, series_date, starts, ends, starts_at, ends_at)
		VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`
	);
	const seat = db.prepare(`INSERT OR IGNORE INTO seat VALUES (?, ?, 'approved', ?)`);
	for (const date of dates) {
		const starts = `${date}T${time}`;
		const ends = jam.end_time && endOf(starts, jam.end_time);
		const startsAt = toInstant(starts, jam.tz);
		const endsAt = ends ? toInstant(ends, jam.tz) : startsAt + DEFAULT_LENGTH;
		const { changes, lastInsertRowid } = insert.run(jamId, date, starts, ends, startsAt, endsAt);
		if (changes && jam.organizer_id !== null) seat.run(lastInsertRowid, jam.organizer_id, now);
	}
}

const BATCH = 100;

/**
 * Keeps every recurring jam written far enough ahead. Run at start and a few times a day.
 * Works in batches and lets requests through between them.
 */
export async function extendRecurring(db: Db, now = Date.now()) {
	const next = db.prepare<[number, number], { id: number }>(
		'SELECT id FROM jam WHERE recurrence IS NOT NULL AND id > ? ORDER BY id LIMIT ?'
	);
	const write = db.transaction((batch: { id: number }[]) => {
		for (const { id } of batch) writeDates(db, id, now);
	});
	let last = 0;
	while (db.open) {
		const batch = next.all(last, BATCH);
		if (!batch.length) return;
		write(batch);
		last = batch[batch.length - 1].id;
		await new Promise((done) => setImmediate(done));
	}
}
