import type { Cost, Equipment, Genre, Instrument, Level, Recurrence, When } from '#lib/keys.ts';
import { boxesAround, cellOf, kmBetween, type Cell, type Point } from '#lib/grid.ts';
import type { Db } from './db.ts';
import { enterRoom } from './rooms.ts';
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

export type Status = 'open' | 'nearlyFull' | 'full' | 'unconfirmed' | 'cancelled';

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

/** What someone is in a jam. Null when nothing, or without an account. */
export type Role = 'organizer' | 'approved' | 'requested' | 'declined' | null;

export interface Person {
	id: number;
	name: string;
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
	/** Someone says that it no longer exists. */
	doubted: boolean;
	hidden: boolean;
	cancelled: boolean;
	past: boolean;
	/** Cancelled as a whole: no more dates will come. */
	ended: boolean;
	/** Taken down after a report. Only those who were going still see it. */
	removed: boolean;
	/** The viewer blocked whoever organises it. */
	blocked: boolean;
	approval: boolean;
	/** Only for the people chosen by whoever organises. */
	private: boolean;
	otherDates: string[];
	role: Role;
	/** Already approved for another date, so joining does not need it again. */
	trusted: boolean;
	saved: boolean;
	/** Null without an account: then only how many go is shown. */
	people: { organizer: Person | null; going: Person[] } | null;
	/** Only for whoever organises. */
	requests: Person[];
	/** Who may see it when it is private. Only for whoever organises. */
	guests: Person[];
	/** The viewer is one of them. */
	invited: boolean;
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

export interface Row {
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
	cancelled: number;
}

// Never the exact point or the address: whoever adds them must check for an approved seat.
export const PUBLIC_COLUMNS = `j.id, o.id AS occurrenceId, j.kind, j.title, j.area, o.series_date AS seriesDate, o.starts, o.ends, o.starts_at, o.ends_at,
	o.cancelled OR j.removed_by IS NOT NULL AS cancelled, j.recurrence, j.capacity, j.approval, j.confirmed_at, j.public_lat, j.public_lon,
	(SELECT count(*) FROM seat s WHERE s.occurrence_id = o.id AND s.status = 'approved') AS taken`;

function statusOf(row: Row, now: number): Status {
	if (row.cancelled) return 'cancelled';
	if (row.confirmed_at !== null && row.confirmed_at < now - UNCONFIRMED_AFTER) return 'unconfirmed';
	if (row.capacity === null) return 'open';
	const free = row.capacity - row.taken;
	return free <= 0 ? 'full' : free === 1 ? 'nearlyFull' : 'open';
}

export function tagsOf(db: Db, id: number) {
	const tags: Record<string, string[]> = { genre: [], need: [], language: [], equipment: [] };
	const rows = db
		.prepare<[number], { kind: string; key: string }>(
			'SELECT kind, key FROM jam_tag WHERE jam_id = ? ORDER BY position'
		)
		.all(id);
	for (const { kind, key } of rows) tags[kind].push(key);
	return tags;
}

export function toCard(db: Db, row: Row, now: number): Omit<JamCard, 'km'> {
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
	now = Date.now(),
	/** The jams of those they blocked are left out. */
	viewer: number | null = null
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
			AND j.visibility = 'public' AND j.merged_into IS NULL AND j.removed_by IS NULL
			AND NOT EXISTS (SELECT 1 FROM block WHERE user_id = ? AND other_id = j.organizer_id)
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
				viewer,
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

/** Undefined when it does not exist or the viewer may not know that it does. */
export function getJam(
	db: Db,
	id: number,
	date: string | undefined,
	viewer: number | null,
	now = Date.now()
): JamDetail | undefined {
	const row = db
		.prepare<
			unknown[],
			Row & {
				city_id: number;
				organizer_id: number | null;
				description: string;
				level: Level | 'all';
				cost: Cost;
				visibility: 'public' | 'list';
				invited: number;
				removed: number;
				blocked: number;
				doubts: number;
				doubted: number;
				last_date: string | null;
				seat: 'approved' | 'requested' | 'declined' | null;
				trusted: number;
				saved: number;
				address: string | null;
			}
		>(
			`SELECT ${PUBLIC_COLUMNS}, j.city_id, j.organizer_id, j.description, j.level, j.cost, j.doubts, j.last_date, j.visibility, j.removed_by IS NOT NULL AS removed,
				EXISTS (SELECT 1 FROM block WHERE user_id = @viewer AND other_id = j.organizer_id) AS blocked,
				EXISTS (SELECT 1 FROM guest WHERE jam_id = j.id AND user_id = @viewer) AS invited,
				EXISTS (SELECT 1 FROM doubt WHERE jam_id = j.id) AS doubted,
				EXISTS (SELECT 1 FROM trusted WHERE jam_id = j.id AND user_id = @viewer) AS trusted,
				EXISTS (SELECT 1 FROM saved WHERE jam_id = j.id AND user_id = @viewer) AS saved,
				mine.status AS seat,
				CASE WHEN j.approval = 0 OR j.organizer_id = @viewer OR mine.status = 'approved' THEN j.address END AS address
			FROM jam j JOIN occurrence o ON o.jam_id = j.id
				LEFT JOIN seat mine ON mine.occurrence_id = o.id AND mine.user_id = @viewer
			WHERE j.id = @id AND j.merged_into IS NULL
				AND (j.removed_by IS NULL OR j.organizer_id = @viewer OR mine.status = 'approved') AND (@date IS NULL OR o.series_date = @date)
				AND (j.visibility = 'public' OR j.organizer_id = @viewer
					OR EXISTS (SELECT 1 FROM guest WHERE jam_id = j.id AND user_id = @viewer))
			ORDER BY (o.ends_at > @now AND (o.cancelled = 0 OR @date IS NOT NULL)) DESC, abs(o.starts_at - @now) LIMIT 1`
		)
		.get({ id, date: date ?? null, viewer, now });
	if (!row) return undefined;
	const tags = tagsOf(db, id);
	const organizes = viewer !== null && row.organizer_id === viewer;
	const withSeat = (status: 'approved' | 'requested') =>
		db
			.prepare<[number, string, number | null], Person>(
				`SELECT user.id, user.name FROM seat JOIN user ON user.id = user_id
				WHERE occurrence_id = ? AND status = ?
					AND NOT EXISTS (SELECT 1 FROM block WHERE block.user_id = user.id AND other_id = ?)
				ORDER BY seat.created_at, user.id`
			)
			// Nobody sees by name those who blocked them.
			.all(row.occurrenceId, status, viewer);
	const going = viewer !== null && row.kind === 'user' ? withSeat('approved') : null;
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
		doubted: row.doubted === 1,
		hidden:
			row.confirmed_at !== null &&
			(row.confirmed_at <= now - HIDDEN_AFTER || row.doubts >= DOUBTS_TO_HIDE),
		cancelled: row.cancelled === 1,
		past: row.ends_at <= now,
		ended: row.last_date !== null,
		removed: row.removed === 1,
		blocked: row.blocked === 1,
		approval: row.approval === 1,
		private: row.visibility === 'list',
		invited: row.invited === 1,
		otherDates: db
			.prepare<[number, number, number], { series_date: string }>(
				`SELECT series_date FROM occurrence WHERE jam_id = ? AND ends_at > ? AND id <> ? AND cancelled = 0
				ORDER BY starts_at LIMIT 4`
			)
			.all(id, now, row.occurrenceId)
			.map((o) => o.series_date),
		role: organizes ? 'organizer' : row.seat,
		trusted: row.trusted === 1,
		saved: row.saved === 1,
		people: going && {
			organizer: going.find((p) => p.id === row.organizer_id) ?? null,
			going: going.filter((p) => p.id !== row.organizer_id)
		},
		requests: organizes ? withSeat('requested') : [],
		guests: organizes
			? db
					.prepare<[number], Person>(
						`SELECT user.id, user.name FROM guest JOIN user ON user.id = user_id
						WHERE jam_id = ? ORDER BY guest.created_at, user.id`
					)
					.all(id)
			: []
	};
}

/** Where the entry of a merged jam leads now. */
export function mergedInto(db: Db, id: number): number | undefined {
	return db
		.prepare<[number], { id: number }>(
			`WITH RECURSIVE step(id, next) AS (
				SELECT id, merged_into FROM jam WHERE id = ?
				UNION SELECT jam.id, jam.merged_into FROM step JOIN jam ON jam.id = step.next
			) SELECT id FROM step WHERE next IS NULL AND (SELECT count(*) FROM step) > 1`
		)
		.get(id)?.id;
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
	capacity?: number | null;
	/** Local date and time of the first one. */
	starts: string;
	endTime?: string | null;
	recurrence?: Recurrence | null;
	confirmedAt?: number;
	genres: Genre[];
	needs?: Instrument[];
	languages?: string[];
	equipment?: Equipment[];
}

export function writeTags(
	db: Db,
	id: number,
	{
		genres,
		needs = [],
		languages = [],
		equipment = []
	}: Pick<NewJam, 'genres' | 'needs' | 'languages' | 'equipment'>
) {
	db.prepare('DELETE FROM jam_tag WHERE jam_id = ?').run(id);
	const tag = db.prepare('INSERT INTO jam_tag VALUES (?, ?, ?, ?)');
	const tags = { genre: genres, need: needs, language: languages, equipment };
	for (const [kind, keys] of Object.entries(tags))
		keys.forEach((key, i) => tag.run(id, kind, key, i));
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
		writeTags(db, id, jam);
		writeDates(db, id, now);
		if (jam.organizerId !== undefined) enterRoom(db, id, jam.organizerId, now);
		return id;
	})();
}

interface Series {
	first_start: string;
	end_time: string | null;
	recurrence: Recurrence | null;
	last_date: string | null;
	organizer_id: number | null;
	tz: string;
}
const seriesOf = (db: Db, jamId: number) =>
	db
		.prepare<[number], Series>(
			`SELECT first_start, end_time, recurrence, last_date, organizer_id, c.tz
			FROM jam JOIN city c ON c.id = city_id WHERE jam.id = ?`
		)
		.get(jamId)!;

function datesFor(series: Series, now: number): string[] {
	const first = series.first_start.slice(0, 10);
	if (!series.recurrence) return [first];
	const today = localNow(series.tz, now).slice(0, 10);
	// From yesterday: one that began last night may still be going.
	const until = addDays(today, DAYS_AHEAD);
	const last = series.last_date !== null && series.last_date < until ? series.last_date : until;
	return datesOf(first, series.recurrence, addDays(today, -1), last);
}

/** Local and absolute times of one date. */
export function timesOf(starts: string, endTime: string | null, tz: string) {
	const ends = endTime && endOf(starts, endTime);
	const startsAt = toInstant(starts, tz);
	return { starts, ends, startsAt, endsAt: ends ? toInstant(ends, tz) : startsAt + DEFAULT_LENGTH };
}

/** Writes the missing dates of a jam. Dates already written are left as they are. */
function writeDates(db: Db, jamId: number, now: number) {
	const series = seriesOf(db, jamId);
	const insert = db.prepare(
		`INSERT INTO occurrence (jam_id, series_date, starts, ends, starts_at, ends_at)
		VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`
	);
	const seat = db.prepare(
		`INSERT OR IGNORE INTO seat (occurrence_id, user_id, status, created_at) VALUES (?, ?, 'approved', ?)`
	);
	for (const date of datesFor(series, now)) {
		const t = timesOf(date + series.first_start.slice(10), series.end_time, series.tz);
		const { changes, lastInsertRowid } = insert.run(
			jamId,
			date,
			t.starts,
			t.ends,
			t.startsAt,
			t.endsAt
		);
		if (changes && series.organizer_id !== null)
			seat.run(lastInsertRowid, series.organizer_id, now);
	}
}

/**
 * Applies a new schedule to the dates to come. The past stays, and so do dates changed by
 * themselves. Dates that no longer fit are cancelled if someone else was going, until they fit again.
 */
export function rewriteDates(db: Db, jamId: number, previousFirst: string, now: number) {
	const series = seriesOf(db, jamId);
	const wanted = new Set(datesFor(series, now));
	const move = db.prepare(
		`UPDATE occurrence SET series_date = ?, starts = ?, ends = ?, starts_at = ?, ends_at = ? WHERE id = ?`
	);
	const back = db.prepare('UPDATE occurrence SET cancelled = 0, unfit = 0 WHERE id = ?');
	const time = series.first_start.slice(10);
	const rows = db
		.prepare<
			[number],
			{
				id: number;
				date: string;
				moved: number;
				unfit: number;
				starts_at: number;
				ends_at: number;
				others: number;
			}
		>(
			`SELECT id, series_date AS date, moved, unfit, starts_at, ends_at, EXISTS (
				SELECT 1 FROM seat JOIN jam ON jam.id = jam_id
				WHERE occurrence_id = occurrence.id AND status <> 'declined' AND user_id <> organizer_id
			) AS others FROM occurrence WHERE jam_id = ?`
		)
		.all(jamId);
	const single = series.recurrence ? undefined : series.first_start.slice(0, 10);
	for (const row of rows) {
		// A jam with one date can be changed while it goes on; the rest, before they start.
		if ((single === undefined ? row.starts_at : row.ends_at) <= now) continue;
		// Its only date moves with the people who were going.
		const target =
			single !== undefined && row.date === previousFirst && !rows.some((r) => r.date === single)
				? single
				: row.date;
		if (wanted.has(target)) {
			// Whoever changes the day and then goes back gets back those who were going.
			if (row.unfit) back.run(row.id);
			if (row.moved) continue;
			const t = timesOf(target + time, series.end_time, series.tz);
			move.run(target, t.starts, t.ends, t.startsAt, t.endsAt, row.id);
		} else if (row.others)
			// Those cancelled before by hand stay so.
			db.prepare(
				'UPDATE occurrence SET cancelled = 1, unfit = 1 WHERE id = ? AND cancelled = 0'
			).run(row.id);
		else db.prepare('DELETE FROM occurrence WHERE id = ?').run(row.id);
	}
	writeDates(db, jamId, now);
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
