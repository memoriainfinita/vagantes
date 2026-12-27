import type { Db } from './db.ts';
import type { Person } from './jams.ts';
import { leaveRoom } from './rooms.ts';

/** One of the two blocked the other. */
export const apart = (db: Db, a: number, b: number): boolean =>
	db
		.prepare(
			'SELECT 1 FROM block WHERE (user_id = ? AND other_id = ?) OR (user_id = ? AND other_id = ?)'
		)
		.get(a, b, b, a) !== undefined;

/** Also takes them out of the jams to come of whoever blocks. */
export const block = (db: Db, userId: number, otherId: number, now = Date.now()) =>
	db
		.transaction(() => {
			if (userId === otherId) return;
			db.prepare('INSERT OR IGNORE INTO block SELECT ?, id, ? FROM user WHERE id = ?').run(
				userId,
				now,
				otherId
			);
			db.prepare(
				`DELETE FROM seat WHERE user_id = ? AND occurrence_id IN (
					SELECT occurrence.id FROM occurrence JOIN jam ON jam.id = jam_id
					WHERE organizer_id = ? AND ends_at > ?)`
			).run(otherId, userId, now);
			for (const table of ['trusted', 'guest'])
				db.prepare(
					`DELETE FROM ${table} WHERE user_id = ? AND jam_id IN (SELECT id FROM jam WHERE organizer_id = ?)`
				).run(otherId, userId);
			const jams = db
				.prepare<[number, number], { id: number }>(
					`SELECT jam_id AS id FROM room JOIN member ON room_id = room.id JOIN jam ON jam.id = jam_id
					WHERE user_id = ? AND organizer_id = ?`
				)
				.all(otherId, userId);
			for (const { id } of jams) leaveRoom(db, id, otherId);
		})
		.immediate();

export const unblock = (db: Db, userId: number, otherId: number) =>
	db.prepare('DELETE FROM block WHERE user_id = ? AND other_id = ?').run(userId, otherId);

export const blockedBy = (db: Db, userId: number): Person[] =>
	db
		.prepare<[number], Person>(
			'SELECT id, name FROM block JOIN user ON id = other_id WHERE user_id = ? ORDER BY block.created_at DESC'
		)
		.all(userId);
