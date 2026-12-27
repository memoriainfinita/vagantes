import type { Lang } from '#lib/keys.ts';
import type { Db } from './db.ts';
import { localNow } from './dates.ts';
import { PUBLIC_COLUMNS, toCard, type JamCard, type Row } from './jams.ts';

export type Part = 'organizer' | 'approved' | 'requested' | 'saved' | 'invited';
export type MyJam = Omit<JamCard, 'km'> & {
	part: Part;
	city: string;
	today: string;
	/** People waiting for an answer from whoever organises. */
	waiting: number;
};

/** Jams to come in which someone takes part or that they saved, in every city. */
export function myJams(db: Db, userId: number, lang: Lang, now = Date.now()): MyJam[] {
	return db
		.prepare<unknown[], Row & { part: Part; city: string; tz: string; waiting: number }>(
			`SELECT ${PUBLIC_COLUMNS}, coalesce(n.name, c.name) AS city, c.tz,
				CASE WHEN j.organizer_id = @user THEN 'organizer' ELSE coalesce(mine.status, CASE WHEN EXISTS (
					SELECT 1 FROM saved WHERE jam_id = j.id AND user_id = @user) THEN 'saved' ELSE 'invited' END) END AS part,
				CASE WHEN j.organizer_id = @user THEN (
					SELECT count(*) FROM seat WHERE occurrence_id = o.id AND status = 'requested') ELSE 0 END AS waiting
			FROM occurrence o JOIN jam j ON j.id = o.jam_id JOIN city c ON c.id = j.city_id
				LEFT JOIN city_name n ON n.city_id = c.id AND n.lang = @lang
				LEFT JOIN seat mine ON mine.occurrence_id = o.id AND mine.user_id = @user AND mine.status <> 'declined'
			WHERE o.ends_at > @now AND j.merged_into IS NULL AND (
				(o.id IN (SELECT occurrence_id FROM seat WHERE user_id = @user AND status <> 'declined')
					AND j.organizer_id IS NOT @user)
				-- Of the own ones, the next date and those with people waiting.
				OR (j.organizer_id = @user AND (
					o.id = (SELECT id FROM occurrence WHERE jam_id = j.id AND ends_at > @now
						ORDER BY cancelled, starts_at LIMIT 1)
					OR EXISTS (SELECT 1 FROM seat WHERE occurrence_id = o.id AND status = 'requested')))
				-- Of one saved or shared with them, only the next date.
				OR o.id IN (
					SELECT (SELECT id FROM occurrence WHERE jam_id = shown.id AND ends_at > @now
						ORDER BY cancelled, starts_at LIMIT 1)
					FROM jam shown
					WHERE NOT EXISTS (SELECT 1 FROM block WHERE user_id = @user AND other_id = organizer_id) AND (
						(visibility = 'public' AND id IN (SELECT jam_id FROM saved WHERE user_id = @user))
						OR (visibility = 'list' AND id IN (SELECT jam_id FROM guest WHERE user_id = @user)))
						AND removed_by IS NULL
				)
			) ORDER BY o.starts_at, o.id`
		)
		.all({ user: userId, lang, now })
		.map((row) => ({
			...toCard(db, row, now),
			part: row.part,
			city: row.city,
			today: localNow(row.tz, now).slice(0, 10),
			waiting: row.waiting
		}));
}
