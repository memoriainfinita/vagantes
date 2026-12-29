import { boxesAround, kmBetween, type Point } from '#lib/grid.ts';
import { isNew, type User } from './accounts.ts';
import type { Db } from './db.ts';
import {
	readData,
	readDate,
	writeData,
	writeDate,
	type ChangedField,
	type DateData,
	type JamData
} from './editing.ts';
import { createJam, type NewJam } from './jams.ts';
import { isClosedPlace } from './reports.ts';

const WEEK = 7 * 86_400_000;
/** Limits of new accounts, the same for all of them and shown in the app. */
export const NEW_JAMS = 3;
export const NEW_VENUE_JAMS = 3;
const NEARBY_KM = 0.25;

type Undo = { jam: JamData } | { date: DateData } | { merged: number } | { separated: number };
type Kind = 'created' | 'edited' | 'date' | 'merged' | 'separated';

function record(
	db: Db,
	jamId: number,
	userId: number,
	kind: Kind,
	{ fields = [], before }: { fields?: ChangedField[]; before?: Undo },
	now: number
) {
	db.prepare(
		'INSERT INTO revision (jam_id, user_id, kind, fields, before, created_at) VALUES (?, ?, ?, ?, ?, ?)'
	).run(jamId, userId, kind, JSON.stringify(fields), before ? JSON.stringify(before) : null, now);
}

/** Whether someone may publish one more, for the limits of new accounts. */
export function mayPublish(db: Db, user: User, kind: 'user' | 'venue', now = Date.now()): boolean {
	if (user.role === 'admin' || !isNew(user, now)) return true;
	const count =
		kind === 'user'
			? db
					.prepare(
						`SELECT count(*) FROM jam WHERE organizer_id = ? AND EXISTS (
							SELECT 1 FROM occurrence WHERE jam_id = jam.id AND ends_at > ? AND cancelled = 0)`
					)
					.pluck()
					.get(user.id, now)
			: db
					.prepare(
						`SELECT count(*) FROM revision WHERE user_id = ? AND created_at > ? AND kind = 'created'`
					)
					.pluck()
					.get(user.id, now - WEEK);
	return (count as number) < (kind === 'user' ? NEW_JAMS : NEW_VENUE_JAMS);
}

/** 'withdrawn': the venue asked not to be listed. */
export const publish = (
	db: Db,
	user: User,
	jam: Omit<NewJam, 'organizerId'>,
	now = Date.now()
): number | 'limit' | 'withdrawn' =>
	db
		.transaction(() => {
			if (!mayPublish(db, user, jam.kind, now)) return 'limit' as const;
			if (jam.kind === 'venue' && isClosedPlace(db, jam.cityId, jam)) return 'withdrawn' as const;
			const id = createJam(
				db,
				{ ...jam, organizerId: jam.kind === 'user' ? user.id : undefined },
				now
			);
			if (jam.kind === 'venue') record(db, id, user.id, 'created', {}, now);
			return id;
		})
		.immediate();

export interface Similar {
	id: number;
	title: string;
	address: string;
}
/** Venue jams at the same place or next to it. */
export function similarTo(db: Db, at: Point, except = 0): Similar[] {
	const near = db.prepare<unknown[], Similar & Point>(
		`SELECT jam.id, title, address, public_lat AS lat, public_lon AS lon FROM jam_geo JOIN jam ON jam.id = jam_geo.id
		WHERE north >= ? AND south <= ? AND east >= ? AND west <= ?
			AND kind = 'venue' AND merged_into IS NULL AND removed_by IS NULL AND jam.id <> ?`
	);
	return boxesAround(at, NEARBY_KM)
		.flatMap((b) => near.all(b.south, b.north, b.west, b.east, except))
		.map((row) => ({ row, km: kmBetween(at, row) }))
		.filter(({ km }) => km <= NEARBY_KM)
		.sort((a, b) => a.km - b.km)
		.slice(0, 5)
		.map(({ row: { id, title, address } }) => ({ id, title, address }));
}

export const confirm = (db: Db, id: number, now = Date.now()) =>
	db
		.transaction(() => {
			db.prepare('DELETE FROM doubt WHERE jam_id = ?').run(id);
			db.prepare(`UPDATE jam SET confirmed_at = ?, doubts = 0 WHERE id = ? AND kind = 'venue'`).run(
				now,
				id
			);
		})
		.immediate();

export const doubt = (db: Db, id: number, user: User, now = Date.now()) =>
	db
		.transaction(() => {
			db.prepare(
				`INSERT OR IGNORE INTO doubt SELECT id, ?, ?, ? FROM jam WHERE id = ? AND kind = 'venue'`
			).run(user.id, isNew(user, now) ? 0 : 1, now, id);
			db.prepare(
				'UPDATE jam SET doubts = (SELECT count(*) FROM doubt WHERE jam_id = jam.id AND counts = 1) WHERE id = ?'
			).run(id);
		})
		.immediate();

/** Corrects a venue jam, which also confirms it. False when the venue there asked not to be listed. */
export const correct = (db: Db, id: number, user: User, data: JamData, now = Date.now()) =>
	db
		.transaction(() => {
			const { cityId } = db
				.prepare<[number], { cityId: number }>('SELECT city_id AS cityId FROM jam WHERE id = ?')
				.get(id)!;
			if (isClosedPlace(db, cityId, data)) return false;
			const before = readData(db, id);
			const fields = writeData(db, id, data, now, user.id);
			if (fields?.length)
				record(db, id, user.id, 'edited', { fields, before: { jam: before } }, now);
			confirm(db, id, now);
			return true;
		})
		.immediate();

export const correctDate = (
	db: Db,
	id: number,
	occurrenceId: number,
	user: User,
	data: Omit<DateData, 'date'>,
	now = Date.now()
) =>
	db
		.transaction(() => {
			const before = readDate(db, occurrenceId);
			writeDate(db, occurrenceId, data, now, user.id);
			record(db, id, user.id, 'date', { before: { date: before } }, now);
		})
		.immediate();

/** Joins two entries of the same jam. The other one leaves the listing and leads to this one. */
export const merge = (db: Db, id: number, other: number, user: User, now = Date.now()): boolean =>
	db
		.transaction(() => {
			if (isNew(user, now) && user.role !== 'admin') return false;
			const at = db
				.prepare<[number], Point>(
					`SELECT public_lat AS lat, public_lon AS lon FROM jam WHERE id = ? AND kind = 'venue' AND merged_into IS NULL`
				)
				.get(id);
			if (!at || !similarTo(db, at, id).some((s) => s.id === other)) return false;
			db.prepare('UPDATE jam SET merged_into = ? WHERE id = ?').run(id, other);
			record(db, id, user.id, 'merged', { before: { merged: other } }, now);
			return true;
		})
		.immediate();

export interface Revision {
	id: number;
	kind: Kind;
	fields: ChangedField[];
	/** Null when the account no longer exists. */
	who: string | null;
	at: number;
	canUndo: boolean;
	/** Which date, when it changed only one. */
	date: string | null;
}
export const history = (db: Db, id: number): Revision[] =>
	db
		.prepare<
			[number],
			Omit<Revision, 'fields' | 'canUndo'> & { fields: string; before: string | null }
		>(
			`SELECT revision.id, kind, fields, name AS who, revision.created_at AS at, before,
				json_extract(before, '$.date.date') AS date
			FROM revision LEFT JOIN user ON user.id = user_id WHERE jam_id = ? ORDER BY revision.id DESC LIMIT 20`
		)
		.all(id)
		.map(({ fields, before, ...rest }) => ({
			...rest,
			fields: JSON.parse(fields) as ChangedField[],
			canUndo: before !== null
		}));

/**
 * Leaves the jam as it was before a change. It is one more change, so it can be undone too.
 * False when that would take it to a venue that asked not to be listed.
 */
export const undo = (
	db: Db,
	id: number,
	revisionId: number,
	user: User,
	now = Date.now()
): boolean =>
	db
		.transaction(() => {
			const stored = db
				.prepare<[number, number], { before: string | null }>(
					'SELECT before FROM revision WHERE id = ? AND jam_id = ?'
				)
				.get(revisionId, id)?.before;
			if (!stored) return true;
			const before = JSON.parse(stored) as Undo;
			if ('jam' in before) {
				const { cityId } = db
					.prepare<[number], { cityId: number }>('SELECT city_id AS cityId FROM jam WHERE id = ?')
					.get(id)!;
				if (isClosedPlace(db, cityId, before.jam)) return false;
				const current = readData(db, id);
				const fields = writeData(db, id, before.jam, now, user.id);
				if (fields?.length)
					record(db, id, user.id, 'edited', { fields, before: { jam: current } }, now);
			} else if ('date' in before) {
				const occurrence = db
					.prepare<[number, string], { id: number }>(
						'SELECT id FROM occurrence WHERE jam_id = ? AND series_date = ?'
					)
					.get(id, before.date.date);
				if (occurrence) correctDate(db, id, occurrence.id, user, before.date, now);
			} else {
				const separate = 'merged' in before;
				const other = separate ? before.merged : before.separated;
				// Joining them again is joining them, which new accounts may not do.
				if (!separate && isNew(user, now) && user.role !== 'admin') return true;
				const { changes } = db
					.prepare('UPDATE jam SET merged_into = ? WHERE id = ? AND merged_into IS ?')
					.run(separate ? null : id, other, separate ? id : null);
				if (!changes) return true;
				if (separate) record(db, id, user.id, 'separated', { before: { separated: other } }, now);
				else record(db, id, user.id, 'merged', { before: { merged: other } }, now);
			}
			return true;
		})
		.immediate();
