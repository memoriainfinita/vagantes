import type { Instrument } from '#lib/keys.ts';
import type { Db } from './db.ts';
import { normalize } from './cities.ts';
import type { Person } from './jams.ts';
import { post } from './notices.ts';
import { leaveRoom } from './rooms.ts';

export interface Found extends Person {
	instruments: Instrument[];
}
/**
 * People by name, to share a private jam with them. Only those listed as musicians or who have
 * played with whoever asks: an account that says nothing of itself is not to be found.
 */
export function searchPeople(db: Db, query: string, asking: number, jamId: number): Found[] {
	const q = normalize(query);
	if (q.length < 2) return [];
	return db
		.prepare<unknown[], Person & { instruments: string }>(
			`SELECT u.id, u.name, (SELECT json_group_array(key) FROM (
				SELECT key FROM user_tag WHERE user_id = u.id AND kind = 'instrument' ORDER BY position)) AS instruments
			FROM user u WHERE u.id <> @asking AND u.suspended_by IS NULL
				AND NOT EXISTS (SELECT 1 FROM block WHERE (user_id = @asking AND other_id = u.id)
					OR (user_id = u.id AND other_id = @asking))
				AND instr(' ' || plain(u.name), ' ' || @q) > 0
				AND u.id NOT IN (SELECT user_id FROM guest WHERE jam_id = @jam)
				AND (EXISTS (SELECT 1 FROM user_tag WHERE user_id = u.id AND kind = 'instrument')
					OR EXISTS (SELECT 1 FROM seat a JOIN seat b ON b.occurrence_id = a.occurrence_id
						WHERE a.user_id = u.id AND b.user_id = @asking AND a.status = 'approved' AND b.status = 'approved'))
			ORDER BY length(u.name), u.id LIMIT 10`
		)
		.all({ q, asking, jam: jamId })
		.map((row) => ({ ...row, instruments: JSON.parse(row.instruments) as Instrument[] }));
}

export const addGuest = (db: Db, jamId: number, userId: number, now = Date.now()) =>
	db
		.transaction(() => {
			const { changes } = db
				.prepare(
					`INSERT OR IGNORE INTO guest SELECT jam.id, user.id, ? FROM jam, user
			WHERE jam.id = ? AND user.id = ? AND visibility = 'list' AND user.id <> organizer_id AND user.name <> ''
				AND NOT EXISTS (SELECT 1 FROM block WHERE (user_id = organizer_id AND other_id = user.id)
					OR (user_id = user.id AND other_id = organizer_id))`
				)
				.run(now, jamId, userId);
			if (changes)
				post(db, userId, { kind: 'invite', jam: jamId }, now, {
					delay: 30_000,
					key: `invite:${jamId}`
				});
			return changes > 0;
		})
		.immediate();

/** Stops showing it to someone, who also loses their seat in the dates to come. */
export const removeGuest = (db: Db, jamId: number, userId: number, now = Date.now()) =>
	db
		.transaction(() => {
			const { changes } = db
				.prepare('DELETE FROM guest WHERE jam_id = ? AND user_id = ?')
				.run(jamId, userId);
			if (!changes) return;
			db.prepare('DELETE FROM trusted WHERE jam_id = ? AND user_id = ?').run(jamId, userId);
			db.prepare(
				`DELETE FROM seat WHERE user_id = ? AND occurrence_id IN (
					SELECT id FROM occurrence WHERE jam_id = ? AND ends_at > ?)`
			).run(userId, jamId, now);
			leaveRoom(db, jamId, userId);
		})
		.immediate();
