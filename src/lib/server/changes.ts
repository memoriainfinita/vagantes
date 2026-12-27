import type { Db } from './db.ts';
import { post } from './notices.ts';

const DAY = 86_400_000;

interface DateRow {
	id: number;
	date: string;
	starts: string;
	ends: string | null;
	starts_at: number;
	/** Cancelled, or taken down with its jam. */
	off: number;
}
const look = (db: Db, jamId: number, now: number) => ({
	dates: new Map(
		db
			.prepare<[number, number], DateRow>(
				`SELECT occurrence.id, series_date AS date, starts, ends, starts_at,
					cancelled OR removed_by IS NOT NULL AS off
				FROM occurrence JOIN jam ON jam.id = jam_id WHERE jam_id = ? AND ends_at > ? ORDER BY series_date`
			)
			.all(jamId, now)
			.map((row) => [row.id, row])
	),
	jam: db
		.prepare<[number], { place: string; cost: string; organizer: number | null }>(
			`SELECT json_array(address, area, lat, lon) AS place, cost, organizer_id AS organizer
			FROM jam WHERE id = ?`
		)
		.get(jamId)!
});

/**
 * Makes a change to a jam and tells it to those who go, asked to or saved it, each one of
 * their own dates. Neither whoever makes the change nor whoever organises is told.
 */
export function telling<T>(
	db: Db,
	jamId: number,
	by: number | null,
	now: number,
	change: () => T
): T {
	const before = look(db, jamId, now);
	const result = change();
	const after = look(db, jamId, now);
	const which = (test: (old: DateRow, current: DateRow) => boolean) =>
		[...before.dates.values()].flatMap((old) => {
			const current = after.dates.get(old.id);
			return current && test(old, current) ? [current] : [];
		});
	const cancelled = which((a, b) => !a.off && b.off === 1);
	const restored = which((a, b) => a.off === 1 && !b.off);
	const moved = which((a, b) => !b.off && (a.starts !== b.starts || a.ends !== b.ends));
	const standing = which((_, b) => !b.off);
	const place = before.jam.place !== after.jam.place;
	const cost = before.jam.cost !== after.jam.cost;
	// Those already reminded of the old time have to be reminded of the new one.
	const remind = db.prepare('UPDATE seat SET reminded = ? WHERE occurrence_id = ?');
	for (const { id, starts_at } of moved) remind.run(starts_at - now <= DAY ? 1 : 0, id);

	const people = new Map<number, Set<number>>();
	const seats = db
		.prepare<[number, number], { user: number; occurrence: number }>(
			`SELECT user_id AS user, occurrence_id AS occurrence FROM seat
			JOIN occurrence ON occurrence.id = occurrence_id
			WHERE jam_id = ? AND ends_at > ? AND status <> 'declined'`
		)
		.all(jamId, now);
	for (const { user, occurrence } of seats)
		people.set(user, (people.get(user) ?? new Set()).add(occurrence));
	const savers = db
		.prepare<[number], { user: number }>('SELECT user_id AS user FROM saved WHERE jam_id = ?')
		.all(jamId);
	// Whoever saved it without a seat is interested in any date.
	for (const { user } of savers)
		if (!people.has(user)) people.set(user, new Set(after.dates.keys()));

	for (const [user, own] of people) {
		if (user === by || user === before.jam.organizer) continue;
		const mine = (rows: DateRow[]) => rows.filter((r) => own.has(r.id)).map((r) => r.date);
		const goes = mine(standing).length > 0;
		const notice = {
			kind: 'change' as const,
			jam: jamId,
			cancelled: mine(cancelled),
			restored: mine(restored),
			moved: mine(moved),
			place: place && goes,
			cost: cost && goes
		};
		const { length } = [...notice.cancelled, ...notice.restored, ...notice.moved];
		if (length || notice.place || notice.cost) post(db, user, notice, now);
	}
	return result;
}
