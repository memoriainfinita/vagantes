import { cellOf } from '#lib/grid.ts';
import type { Cost, Equipment, Genre, Instrument, Level, Recurrence } from '#lib/keys.ts';
import { telling } from './changes.ts';
import type { Db } from './db.ts';
import { addDays, localNow } from './dates.ts';
import { rewriteDates, tagsOf, timesOf, writeTags } from './jams.ts';

/** Everything that can be changed in a jam, with the exact point: only for whoever may edit it. */
export interface JamData {
	title: string;
	description: string;
	area: string;
	address: string;
	lat: number;
	lon: number;
	approval: boolean;
	visibility: 'public' | 'list';
	level: Level | 'all';
	cost: Cost;
	capacity: number | null;
	/** Of the first date of the series. */
	starts: string;
	endTime: string | null;
	recurrence: Recurrence | null;
	genres: Genre[];
	needs: Instrument[];
	languages: string[];
	equipment: Equipment[];
}
export type ChangedField =
	| 'title'
	| 'description'
	| 'genres'
	| 'needs'
	| 'level'
	| 'languages'
	| 'equipment'
	| 'cost'
	| 'schedule'
	| 'area'
	| 'address'
	| 'point'
	| 'capacity'
	| 'approval'
	| 'visibility';

export function readData(db: Db, id: number): JamData {
	const { approval, ...row } = db
		.prepare<
			[number],
			Omit<JamData, 'genres' | 'needs' | 'languages' | 'equipment' | 'approval'> & {
				approval: number;
			}
		>(
			`SELECT title, description, area, address, lat, lon, approval, visibility, level, cost, capacity,
				first_start AS starts, end_time AS endTime, recurrence FROM jam WHERE id = ?`
		)
		.get(id)!;
	const tags = tagsOf(db, id);
	return {
		...row,
		approval: approval === 1,
		genres: tags.genre as Genre[],
		needs: tags.need as Instrument[],
		languages: tags.language,
		equipment: tags.equipment as Equipment[]
	};
}

/** The date a form shows for a recurring jam: the next one and not the first of all. */
export function shownStart(db: Db, id: number, data: JamData, now = Date.now()): string {
	if (!data.recurrence) return data.starts;
	const next = db
		.prepare<[number, number], { date: string }>(
			`SELECT series_date AS date FROM occurrence
			WHERE jam_id = ? AND starts_at > ? AND cancelled = 0 ORDER BY series_date LIMIT 1`
		)
		.get(id, now);
	return next ? next.date + data.starts.slice(10) : data.starts;
}

function changes(a: JamData, b: JamData): ChangedField[] {
	const parts = (d: JamData): Record<ChangedField, unknown> => ({
		title: d.title,
		description: d.description,
		genres: d.genres,
		needs: d.needs,
		level: d.level,
		languages: d.languages,
		equipment: d.equipment,
		cost: d.cost,
		schedule: [d.starts, d.endTime, d.recurrence],
		area: d.area,
		address: d.address,
		point: [d.lat, d.lon],
		capacity: d.capacity,
		approval: d.approval,
		visibility: d.visibility
	});
	const [before, after] = [parts(a), parts(b)];
	return (Object.keys(before) as ChangedField[]).filter(
		(key) => JSON.stringify(before[key]) !== JSON.stringify(after[key])
	);
}

/**
 * Saves all the data and returns what changed. Null when more people go than would fit.
 * `by` is who does it, when it is not whoever organises.
 */
export const writeData = (
	db: Db,
	id: number,
	data: JamData,
	now = Date.now(),
	by: number | null = null
): ChangedField[] | null =>
	db
		.transaction(() =>
			telling(db, id, by, now, () => {
				const before = readData(db, id);
				const changed = changes(before, data);
				if (!changed.length) return changed;
				if (data.capacity !== null) {
					const { most } = db
						.prepare<[number, number], { most: number }>(
							`SELECT coalesce(max(n), 0) AS most FROM (
							SELECT count(*) AS n FROM seat JOIN occurrence ON occurrence.id = occurrence_id
							WHERE jam_id = ? AND ends_at > ? AND status = 'approved' GROUP BY occurrence_id)`
						)
						.get(id, now)!;
					if (data.capacity < most) return null;
				}
				const point = data.approval ? cellOf(data.lat, data.lon) : data;
				db.prepare(
					`UPDATE jam SET title = ?, description = ?, area = ?, address = ?, lat = ?, lon = ?,
					public_lat = ?, public_lon = ?, approval = ?, visibility = ?, level = ?, cost = ?, capacity = ?,
					first_start = ?, end_time = ?, recurrence = ? WHERE id = ?`
				).run(
					data.title,
					data.description,
					data.area,
					data.address,
					data.lat,
					data.lon,
					point.lat,
					point.lon,
					data.approval ? 1 : 0,
					data.visibility,
					data.level,
					data.cost,
					data.capacity,
					data.starts,
					data.endTime,
					data.recurrence,
					id
				);
				writeTags(db, id, data);
				// Those who already go or asked keep seeing it when it stops being for everyone.
				if (before.visibility === 'public' && data.visibility === 'list')
					db.prepare(
						`INSERT OR IGNORE INTO guest SELECT DISTINCT jam_id, user_id, ? FROM seat
					JOIN occurrence ON occurrence.id = occurrence_id JOIN jam ON jam.id = jam_id
					WHERE jam_id = ? AND ends_at > ? AND status <> 'declined' AND user_id <> organizer_id`
					).run(now, id, now);
				if (changed.includes('schedule')) rewriteDates(db, id, before.starts.slice(0, 10), now);
				return changed;
			})
		)
		.immediate();

/** One date as it is, to change it alone. */
export interface DateData {
	date: string;
	starts: string;
	ends: string | null;
	cancelled: boolean;
}
export function readDate(db: Db, occurrenceId: number): DateData {
	const row = db
		.prepare<[number], Omit<DateData, 'cancelled'> & { cancelled: number }>(
			'SELECT series_date AS date, starts, ends, cancelled FROM occurrence WHERE id = ?'
		)
		.get(occurrenceId)!;
	return { ...row, cancelled: row.cancelled === 1 };
}
export const writeDate = (
	db: Db,
	occurrenceId: number,
	data: Omit<DateData, 'date'>,
	now = Date.now(),
	by: number | null = null
) =>
	db
		.transaction(() => {
			const { id, tz, starts, ends } = db
				.prepare<[number], { id: number; tz: string; starts: string; ends: string | null }>(
					`SELECT jam_id AS id, tz, starts, ends FROM occurrence JOIN jam ON jam.id = jam_id
					JOIN city ON city.id = city_id WHERE occurrence.id = ?`
				)
				.get(occurrenceId)!;
			telling(db, id, by, now, () => {
				db.prepare(
					'UPDATE occurrence SET cancelled = @to, unfit = unfit AND cancelled = @to WHERE id = @id'
				).run({ to: data.cancelled ? 1 : 0, id: occurrenceId });
				if (data.starts === starts && data.ends === ends) return;
				const t = timesOf(data.starts, data.ends?.slice(11) ?? null, tz);
				db.prepare(
					'UPDATE occurrence SET starts = ?, ends = ?, starts_at = ?, ends_at = ?, moved = 1 WHERE id = ?'
				).run(t.starts, t.ends, t.startsAt, t.endsAt, occurrenceId);
			});
		})
		.immediate();

/** Cancels every date to come. The jam stays, so that those who were going can see it. */
export const cancelAll = (db: Db, id: number, now = Date.now()) =>
	db
		.transaction(() =>
			telling(db, id, null, now, () => {
				db.prepare('UPDATE occurrence SET cancelled = 1 WHERE jam_id = ? AND ends_at > ?').run(
					id,
					now
				);
				const { tz } = db
					.prepare<[number], { tz: string }>(
						'SELECT tz FROM jam JOIN city ON city.id = city_id WHERE jam.id = ?'
					)
					.get(id)!;
				db.prepare('UPDATE jam SET last_date = ? WHERE id = ?').run(
					addDays(localNow(tz, now).slice(0, 10), -1),
					id
				);
			})
		)
		.immediate();
