import { apart } from './blocks.ts';
import type { Db } from './db.ts';
import { postSeat } from './notices.ts';
import { enterRoom, leaveIfOut, leaveRoom } from './rooms.ts';

export type Joined = 'approved' | 'requested' | 'full' | 'closed';

interface Place {
	jam_id: number;
	kind: 'user' | 'venue';
	organizer_id: number | null;
	approval: number;
	capacity: number | null;
	cancelled: number;
	ends_at: number;
	taken: number;
}
const placeOf = (db: Db, occurrenceId: number) =>
	db
		.prepare<[number], Place>(
			`SELECT jam_id, kind, organizer_id, approval, capacity, cancelled OR removed_by IS NOT NULL AS cancelled, ends_at,
				(SELECT count(*) FROM seat WHERE occurrence_id = occurrence.id AND status = 'approved') AS taken
			FROM occurrence JOIN jam ON jam.id = jam_id WHERE occurrence.id = ?`
		)
		.get(occurrenceId);
const isFull = (place: Place) => place.capacity !== null && place.taken >= place.capacity;
const statusIn = (db: Db, occurrenceId: number, userId: number) =>
	db
		.prepare<[number, number], { status: 'approved' | 'requested' | 'declined' }>(
			'SELECT status FROM seat WHERE occurrence_id = ? AND user_id = ?'
		)
		.get(occurrenceId, userId)?.status;

/** Takes a seat, or asks for it. Counting and taking happen together, so none is given twice. */
export const join = (db: Db, occurrenceId: number, userId: number, now = Date.now()): Joined =>
	db
		.transaction((): Joined => {
			const place = placeOf(db, occurrenceId);
			// Venue jams have no seats to take: people just go.
			if (!place || place.kind === 'venue' || place.cancelled || place.ends_at <= now)
				return 'closed';
			if (place.organizer_id !== null && apart(db, place.organizer_id, userId)) return 'closed';
			const current = statusIn(db, occurrenceId, userId);
			if (current === 'approved') return 'approved';
			if (current === 'declined') return 'closed';
			if (isFull(place)) return 'full';
			const known = db
				.prepare('SELECT 1 FROM trusted WHERE jam_id = ? AND user_id = ?')
				.get(place.jam_id, userId);
			const status = !place.approval || known ? 'approved' : 'requested';
			db.prepare(
				`INSERT INTO seat (occurrence_id, user_id, status, created_at) VALUES (?, ?, ?, ?)
				ON CONFLICT (occurrence_id, user_id) DO UPDATE SET status = excluded.status`
			).run(occurrenceId, userId, status, now);
			if (status === 'approved') enterRoom(db, place.jam_id, userId, now);
			if (place.organizer_id !== null && status !== current) {
				const what = status === 'approved' ? 'joined' : 'requested';
				postSeat(db, place.organizer_id, { what, occurrence: occurrenceId, who: userId }, now);
			}
			return status;
		})
		.immediate();

/** Gives up a seat or a request. Whoever organises has to cancel instead. */
export const leave = (db: Db, occurrenceId: number, userId: number, now = Date.now()) =>
	db
		.transaction(() => {
			const before = statusIn(db, occurrenceId, userId);
			const { changes } = db
				.prepare(
					`DELETE FROM seat WHERE occurrence_id = ? AND user_id = ? AND status <> 'declined'
			AND user_id IS NOT (SELECT organizer_id FROM jam JOIN occurrence ON jam.id = jam_id WHERE occurrence.id = occurrence_id)`
				)
				.run(occurrenceId, userId);
			const place = placeOf(db, occurrenceId);
			if (changes && place) leaveIfOut(db, place.jam_id, userId, now);
			if (changes && before === 'approved' && place?.organizer_id) {
				const notice = { what: 'left' as const, occurrence: occurrenceId, who: userId };
				postSeat(db, place.organizer_id, notice, now);
			}
			return changes > 0;
		})
		.immediate();

export const approve = (
	db: Db,
	occurrenceId: number,
	userId: number,
	now = Date.now()
): 'approved' | 'full' | 'gone' =>
	db
		.transaction(() => {
			const place = placeOf(db, occurrenceId);
			if (!place || statusIn(db, occurrenceId, userId) !== 'requested') return 'gone' as const;
			if (isFull(place)) return 'full' as const;
			db.prepare(`UPDATE seat SET status = 'approved' WHERE occurrence_id = ? AND user_id = ?`).run(
				occurrenceId,
				userId
			);
			db.prepare('INSERT OR IGNORE INTO trusted VALUES (?, ?)').run(place.jam_id, userId);
			enterRoom(db, place.jam_id, userId, now);
			postSeat(db, userId, { what: 'approved', occurrence: occurrenceId }, now);
			return 'approved' as const;
		})
		.immediate();

/** Turns down a request, or takes back a seat in this date and the ones to come. */
export const decline = (db: Db, occurrenceId: number, userId: number, now = Date.now()) =>
	db
		.transaction(() => {
			const place = placeOf(db, occurrenceId);
			if (!place || userId === place.organizer_id) return;
			const status = statusIn(db, occurrenceId, userId);
			if (status === 'requested')
				db.prepare(
					`UPDATE seat SET status = 'declined' WHERE occurrence_id = ? AND user_id = ?`
				).run(occurrenceId, userId);
			else if (status === 'approved') {
				db.prepare('DELETE FROM trusted WHERE jam_id = ? AND user_id = ?').run(
					place.jam_id,
					userId
				);
				db.prepare(
					`UPDATE seat SET status = 'declined' WHERE user_id = ? AND occurrence_id IN (
						SELECT id FROM occurrence WHERE jam_id = ? AND ends_at > ?)`
				).run(userId, place.jam_id, now);
				leaveRoom(db, place.jam_id, userId);
			}
			if (status === 'requested' || status === 'approved') {
				const what = status === 'requested' ? 'declined' : 'dropped';
				postSeat(db, userId, { what, occurrence: occurrenceId }, now);
			}
		})
		.immediate();

export function setSaved(db: Db, jamId: number, userId: number, saved: boolean, now = Date.now()) {
	if (saved) db.prepare('INSERT OR IGNORE INTO saved VALUES (?, ?, ?)').run(userId, jamId, now);
	else db.prepare('DELETE FROM saved WHERE user_id = ? AND jam_id = ?').run(userId, jamId);
}
