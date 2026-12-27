import { boxesAround, kmBetween, type Point } from '#lib/grid.ts';
import type { Genre, Lang } from '#lib/keys.ts';
import { FOLLOW_KM, MAX_FOLLOWS } from '#lib/notices.ts';
import { cityById, type City } from './cities.ts';
import { localNow } from './dates.ts';
import type { Db } from './db.ts';
import { post } from './notices.ts';

export const followed = (db: Db, userId: number, lang: Lang): City[] =>
	db
		.prepare<[number], number>('SELECT city_id FROM follow WHERE user_id = ? ORDER BY created_at')
		.pluck()
		.all(userId)
		.map((id) => cityById(db, id, lang)!);
export const follows = (db: Db, userId: number, cityId: number): boolean =>
	db.prepare('SELECT 1 FROM follow WHERE user_id = ? AND city_id = ?').get(userId, cityId) !==
	undefined;

/** False when they already follow as many as they can. */
export const follow = (db: Db, userId: number, cityId: number, now = Date.now()): boolean =>
	db
		.transaction(() => {
			if (follows(db, userId, cityId)) return true;
			const count = db
				.prepare<[number], number>('SELECT count(*) FROM follow WHERE user_id = ?')
				.pluck()
				.get(userId)!;
			if (count >= MAX_FOLLOWS) return false;
			// Only what is published from now on is new.
			if (!count)
				db.prepare(
					'UPDATE user SET digest_jam = (SELECT coalesce(max(id), 0) FROM jam) WHERE id = ?'
				).run(userId);
			db.prepare('INSERT INTO follow VALUES (?, ?, ?)').run(userId, cityId, now);
			return true;
		})
		.immediate();
export const unfollow = (db: Db, userId: number, cityId: number) =>
	db.prepare('DELETE FROM follow WHERE user_id = ? AND city_id = ?').run(userId, cityId);

export const followedGenres = (db: Db, userId: number): Genre[] =>
	db
		.prepare<[number], Genre>('SELECT key FROM follow_genre WHERE user_id = ? ORDER BY position')
		.pluck()
		.all(userId);
export const setFollowedGenres = (db: Db, userId: number, genres: Genre[]) =>
	db
		.transaction(() => {
			db.prepare('DELETE FROM follow_genre WHERE user_id = ?').run(userId);
			const add = db.prepare('INSERT INTO follow_genre VALUES (?, ?, ?)');
			genres.forEach((genre, i) => add.run(userId, genre, i));
		})
		.immediate();

/** Hours of the day in which new jams are told, in the first city someone follows. */
const TURNS = [10, 18];
const TURN_LENGTH = 3;

/** Leaves one notice, at most twice a day, with every jam published since the last one. */
export function tellNewJams(db: Db, now: number) {
	const people = db
		.prepare<[], { id: number; digest: string | null; digest_jam: number; tz: string }>(
			`SELECT user.id, digest, digest_jam, city.tz FROM user JOIN city ON city.id = (
				SELECT city_id FROM follow WHERE user_id = user.id ORDER BY created_at LIMIT 1)
			WHERE suspended_by IS NULL`
		)
		.all();
	if (!people.length) return;
	const newest = db.prepare<[], number>('SELECT coalesce(max(id), 0) FROM jam').pluck().get()!;
	const cities = db.prepare<[number], Point>(
		'SELECT lat, lon FROM follow JOIN city ON city.id = city_id WHERE user_id = ?'
	);
	const near = db.prepare<unknown[], Point & { id: number }>(
		`SELECT j.id, j.public_lat AS lat, j.public_lon AS lon FROM jam_geo g CROSS JOIN jam j ON j.id = g.id
		WHERE g.north >= @south AND g.south <= @north AND g.east >= @west AND g.west <= @east
			AND j.id > @since AND j.id <= @newest AND j.organizer_id IS NOT @user
			AND j.visibility = 'public' AND j.merged_into IS NULL AND j.removed_by IS NULL
			AND EXISTS (SELECT 1 FROM occurrence WHERE jam_id = j.id AND starts_at > @now AND cancelled = 0)
			AND NOT EXISTS (SELECT 1 FROM block WHERE user_id = @user AND other_id = j.organizer_id)
			AND NOT EXISTS (SELECT 1 FROM seat JOIN occurrence ON occurrence.id = occurrence_id
				WHERE jam_id = j.id AND user_id = @user)
			AND NOT EXISTS (SELECT 1 FROM revision WHERE jam_id = j.id AND user_id = @user AND kind = 'created')
			AND (NOT EXISTS (SELECT 1 FROM follow_genre WHERE user_id = @user) OR EXISTS (
				SELECT 1 FROM follow_genre f JOIN jam_tag t ON t.key = f.key
				WHERE f.user_id = @user AND t.jam_id = j.id AND t.kind = 'genre'))`
	);
	const done = db.prepare('UPDATE user SET digest = ?, digest_jam = ? WHERE id = ?');
	for (const { id: user, digest, digest_jam: since, tz } of people) {
		const local = localNow(tz, now);
		const hour = Number(local.slice(11, 13));
		const turn = TURNS.find((t) => hour >= t && hour < t + TURN_LENGTH);
		if (turn === undefined) continue;
		const name = `${local.slice(0, 10)} ${turn}`;
		if (name === digest) continue;
		const found = new Set<number>();
		if (since < newest)
			for (const city of cities.all(user))
				for (const box of boxesAround(city, FOLLOW_KM))
					for (const jam of near.all({ ...box, since, newest, user, now }))
						if (kmBetween(city, jam) <= FOLLOW_KM) found.add(jam.id);
		db.transaction(() => {
			if (found.size) post(db, user, { kind: 'jams', ids: [...found].sort((a, b) => a - b) }, now);
			done.run(name, newest, user);
		}).immediate();
	}
}
