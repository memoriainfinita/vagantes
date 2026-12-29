import { cellOf } from '#lib/grid.ts';
import type { User } from './accounts.ts';
import { clearJournal, type Db } from './db.ts';
import { cancelAll } from './editing.ts';
import { readProfile, tripsOf } from './musicians.ts';

/** Everything the instance keeps about someone, to take it elsewhere. */
export function exportData(db: Db, user: User) {
	const all = (sql: string) => db.prepare<[number], Record<string, unknown>>(sql).all(user.id);
	const { cityId, ...profile } = readProfile(db, user.id);
	return {
		account: user,
		profile: {
			...profile,
			city: db.prepare('SELECT name, country FROM city WHERE id = ?').get(cityId) ?? null
		},
		trips: tripsOf(db, user.id, 'en'),
		jams: all(
			`SELECT jam.id, title, description, city.name AS city, area, address, jam.lat, jam.lon, approval,
				visibility, level, cost, capacity, first_start, end_time, recurrence, jam.created_at,
				(SELECT group_concat(kind || ':' || key, ' ') FROM jam_tag WHERE jam_id = jam.id) AS tags
			FROM jam JOIN city ON city.id = city_id WHERE organizer_id = ?`
		),
		seats: all(
			`SELECT jam_id, title, starts, status, seat.created_at FROM seat
			JOIN occurrence ON occurrence.id = occurrence_id JOIN jam ON jam.id = jam_id WHERE user_id = ?`
		),
		saved: all(
			'SELECT jam_id, title, saved.created_at FROM saved JOIN jam ON jam.id = jam_id WHERE user_id = ?'
		),
		sharedWithYou: all(
			'SELECT jam_id, title, guest.created_at FROM guest JOIN jam ON jam.id = jam_id WHERE user_id = ?'
		),
		corrections: all('SELECT jam_id, kind, fields, created_at FROM revision WHERE user_id = ?'),
		doubts: all('SELECT jam_id, created_at FROM doubt WHERE user_id = ?'),
		invitations: all('SELECT created_at, expires_at, used_at FROM invite WHERE inviter_id = ?'),
		blocked: all('SELECT other_id AS user_id, created_at FROM block WHERE user_id = ?'),
		messages: all('SELECT room_id, text, created_at FROM message WHERE user_id = ? ORDER BY id'),
		reportsSent: all(
			"SELECT id, reason, text, created_at, CASE appeal_by WHEN 'reporter' THEN appeal_text END AS appeal FROM report WHERE reporter_id = ?"
		),
		decisionsAboutYou: all(
			`SELECT report_id, reason, action, rule, explanation, decision.created_at,
				CASE appeal_by WHEN 'reported' THEN appeal_text END AS appeal
			FROM decision JOIN report ON report.id = report_id WHERE person_id = ? AND action <> 'none'`
		),
		follows: all(
			'SELECT city.name AS city, follow.created_at FROM follow JOIN city ON city.id = city_id WHERE user_id = ?'
		),
		followedGenres: all('SELECT key FROM follow_genre WHERE user_id = ? ORDER BY position'),
		noticesOff: all('SELECT kind FROM quiet WHERE user_id = ?'),
		noticesOnDevices: all(
			'SELECT device, endpoint, push.created_at FROM push JOIN session ON session.id = session_id WHERE user_id = ?'
		),
		sessions: all('SELECT device, created_at, seen_at FROM session WHERE user_id = ?')
	};
}

const NOBODY = `SELECT id FROM user WHERE name = '' AND email IS NULL`;
/** Whose are the jams left by accounts that no longer exist, until their date passes. */
function nobody(db: Db): number {
	const row = db.prepare<[], { id: number }>(NOBODY).get();
	if (row) return row.id;
	return Number(
		db.prepare(`INSERT INTO user (name, created_at) VALUES ('', 0)`).run().lastInsertRowid
	);
}

/**
 * Erases an account. A jam to which others go stays as cancelled, without its text or its
 * address, so that they find out; it goes away once its date passes. The rest goes now.
 */
export function eraseAccount(db: Db, user: User, now = Date.now()) {
	db.transaction(() => {
		const jams = db
			.prepare<[number, number], { id: number; lat: number; lon: number; others: number }>(
				`SELECT id, lat, lon, EXISTS (
						SELECT 1 FROM seat JOIN occurrence ON occurrence.id = occurrence_id
						WHERE jam_id = jam.id AND ends_at > ? AND status <> 'declined' AND user_id <> organizer_id
					) AS others FROM jam WHERE organizer_id = ?`
			)
			.all(now, user.id);
		for (const { id, lat, lon, others } of jams) {
			if (!others) {
				db.prepare('DELETE FROM jam WHERE id = ?').run(id);
				continue;
			}
			cancelAll(db, id, now);
			const cell = cellOf(lat, lon);
			db.prepare(
				`UPDATE jam SET organizer_id = ?, description = '', address = '', approval = 1,
						lat = ?, lon = ?, public_lat = ?, public_lon = ? WHERE id = ?`
			).run(nobody(db), cell.lat, cell.lon, cell.lat, cell.lon, id);
		}
		db.prepare('DELETE FROM challenge WHERE email = ?').run(user.email);
		// Reports about them still to be decided stay until they are; the others go.
		db.prepare(
			`DELETE FROM report WHERE person_id = ? AND EXISTS (SELECT 1 FROM decision WHERE report_id = report.id)
				AND (appeal_at IS NULL OR (SELECT count(*) FROM decision WHERE report_id = report.id) = 2)`
		).run(user.id);
		// The rest hangs from the account and goes with it. Corrections stay without a name.
		db.prepare('DELETE FROM user WHERE id = ?').run(user.id);
	}).immediate();
	clearJournal(db);
}

/** Removes the cancelled jams of erased accounts once they are over. */
export const cleanLeft = (db: Db, now = Date.now()) =>
	db
		.prepare(
			`DELETE FROM jam WHERE organizer_id = (${NOBODY})
			AND NOT EXISTS (SELECT 1 FROM occurrence WHERE jam_id = jam.id AND ends_at > ?)`
		)
		.run(now);
