import { randomBytes } from 'node:crypto';
import { boxesAround, kmBetween, type Point } from '#lib/grid.ts';
import type { Lang } from '#lib/keys.ts';
import { needsRule, type Action, type Reason, type Rule } from '#lib/reports.ts';
import { normalize } from './cities.ts';
import type { Db } from './db.ts';
import { cancelAll } from './editing.ts';
import { telling } from './changes.ts';
import type { Person } from './jams.ts';

const DAY = 86_400_000;
/** Once decided, a report can be appealed for this long, and is then erased. */
export const REPORT_KEPT = 180 * DAY;

export interface NewReport {
	/** Who reports, or an email to answer to, or neither. */
	reporterId: number | null;
	email: string | null;
	lang: Lang;
	reason: Reason;
	text: string;
	personId?: number;
	jamId?: number;
	/** Chosen from a chat of whoever reports. The text is taken from the server. */
	messages?: { room: number; ids: number[] };
}
/** 'messages': none, or not all of the same person. */
export type Filed =
	{ id: number; code: string; problem?: never } | { problem: 'messages' | 'self' };

export const fileReport = (db: Db, report: NewReport, now = Date.now()): Filed =>
	db
		.transaction((): Filed => {
			let person = report.personId ?? null;
			let attached: { id: number; userId: number; text: string; at: number }[] = [];
			if (report.messages && report.reporterId !== null) {
				const { room, ids } = report.messages;
				const wanted = new Set(ids);
				attached = db
					.prepare<[number, number], (typeof attached)[number]>(
						`SELECT message.id, message.user_id AS userId, text, created_at AS at FROM message
						JOIN member ON member.room_id = message.room_id AND member.user_id = ? AND message.id > since
						WHERE message.room_id = ? ORDER BY message.id`
					)
					.all(report.reporterId, room)
					.filter((m) => wanted.has(m.id) && m.userId !== report.reporterId);
				const authors = new Set(attached.map((m) => m.userId));
				if (authors.size > 1 || (person === null && !authors.size)) return { problem: 'messages' };
				person ??= attached[0].userId;
				if (attached.some((m) => m.userId !== person)) return { problem: 'messages' };
			}
			if (person === null && report.jamId !== undefined && report.reason !== 'venue')
				person =
					db
						.prepare<[number], { id: number | null }>(
							'SELECT organizer_id AS id FROM jam WHERE id = ?'
						)
						.get(report.jamId)?.id ?? null;
			if (person !== null && person === report.reporterId) return { problem: 'self' };
			const code = randomBytes(16).toString('base64url');
			const id = Number(
				db
					.prepare(
						`INSERT INTO report (code, reporter_id, email, lang, reason, text, person_id, jam_id, created_at)
						VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
					)
					.run(
						code,
						report.reporterId,
						report.reporterId === null ? report.email : null,
						report.lang,
						report.reason,
						report.text,
						person,
						report.jamId ?? null,
						now
					).lastInsertRowid
			);
			const attach = db.prepare('INSERT INTO report_message VALUES (?, ?, ?, ?)');
			for (const m of attached) attach.run(id, m.id, m.text, m.at);
			return { id, code };
		})
		.immediate();

export type State = 'open' | 'decided' | 'appealed' | 'closed';
export interface Decision {
	action: Action;
	/** The one that was broken. */
	rule: Rule | null;
	explanation: string;
	at: number;
	adminId: number | null;
}
export interface Report {
	id: number;
	reason: Reason;
	text: string;
	at: number;
	state: State;
	reporter: Person | null;
	/** Without an account, where to answer. */
	email: string | null;
	person: Person | null;
	jam: { id: number; title: string; kind: 'user' | 'venue' } | null;
	decisions: Decision[];
	appeal: { by: 'reporter' | 'reported'; text: string; at: number } | null;
}
interface ReportRow {
	id: number;
	code: string;
	reason: Reason;
	text: string;
	created_at: number;
	email: string | null;
	reporter_id: number | null;
	reporter: string | null;
	person_id: number | null;
	person: string | null;
	jam_id: number | null;
	title: string | null;
	kind: 'user' | 'venue' | null;
	appeal_by: 'reporter' | 'reported' | null;
	appeal_text: string | null;
	appeal_at: number | null;
}
function reportsWhere(db: Db, where: string, ...values: unknown[]): Report[] {
	const decisions = db.prepare<[number], Decision>(
		`SELECT action, rule, explanation, created_at AS at, admin_id AS adminId FROM decision WHERE report_id = ? ORDER BY id`
	);
	return db
		.prepare<unknown[], ReportRow>(
			`SELECT report.*, a.name AS reporter, b.name AS person, title, kind FROM report
				LEFT JOIN user a ON a.id = reporter_id LEFT JOIN user b ON b.id = person_id
				LEFT JOIN jam ON jam.id = jam_id
			WHERE ${where} ORDER BY report.id DESC`
		)
		.all(...values)
		.map((r) => {
			const made = decisions.all(r.id);
			return {
				id: r.id,
				reason: r.reason,
				text: r.text,
				at: r.created_at,
				state: !made.length
					? 'open'
					: r.appeal_at === null
						? 'decided'
						: made.length < 2
							? 'appealed'
							: 'closed',
				reporter: r.reporter_id === null ? null : { id: r.reporter_id, name: r.reporter! },
				email: r.email,
				person: r.person_id === null ? null : { id: r.person_id, name: r.person! },
				jam: r.jam_id === null ? null : { id: r.jam_id, title: r.title!, kind: r.kind! },
				decisions: made,
				appeal:
					r.appeal_at === null ? null : { by: r.appeal_by!, text: r.appeal_text!, at: r.appeal_at }
			};
		});
}

export const reportById = (db: Db, id: number) => reportsWhere(db, 'report.id = ?', id).at(0);
export const reportByCode = (db: Db, code: string) =>
	reportsWhere(db, 'report.code = ?', code).at(0);
export const reportsBy = (db: Db, userId: number) => reportsWhere(db, 'reporter_id = ?', userId);
/** Those that led to something against someone. They are not told of the others. */
export const reportsAbout = (db: Db, userId: number) =>
	reportsWhere(
		db,
		`person_id = ? AND EXISTS (SELECT 1 FROM decision WHERE report_id = report.id AND action <> 'none')`,
		userId
	);
export const allReports = (db: Db) => reportsWhere(db, '1');
export const attachedTo = (db: Db, id: number) =>
	db
		.prepare<[number], { id: number; text: string; at: number }>(
			'SELECT message_id AS id, text, created_at AS at FROM report_message WHERE report_id = ? ORDER BY message_id'
		)
		.all(id);

/** What can be decided about it. */
export function actionsFor(report: Report): Action[] {
	if (report.reason === 'venue') return report.jam ? ['withdraw', 'none'] : ['none'];
	const actions: Action[] = ['none'];
	if (report.person) actions.push('warn');
	if (report.jam) actions.push('remove');
	if (report.person) actions.push('suspend');
	return actions;
}
/** Nobody decides on what they are part of, nor on an appeal against themselves. */
export const mayDecide = (report: Report, adminId: number): boolean =>
	(report.state === 'open' || report.state === 'appealed') &&
	report.person?.id !== adminId &&
	report.reporter?.id !== adminId &&
	!report.decisions.some((d) => d.adminId === adminId);

const CLOSE_KM = 0.03;
/** A venue there asked not to be listed. */
export function isClosedPlace(db: Db, cityId: number, at: Point & { address: string }): boolean {
	const address = normalize(at.address);
	return db
		.prepare<[number], Point & { address: string }>(
			'SELECT address, lat, lon FROM closed_place WHERE city_id = ?'
		)
		.all(cityId)
		.some((p) => p.address === address || kmBetween(p, at) <= CLOSE_KM);
}

function withdraw(db: Db, reportId: number, jamId: number) {
	const jam = db
		.prepare<[number], Point & { address: string; cityId: number }>(
			'SELECT address, lat, lon, city_id AS cityId FROM jam WHERE id = ?'
		)
		.get(jamId)!;
	db.prepare(
		'INSERT INTO closed_place (report_id, city_id, address, lat, lon) VALUES (?, ?, ?, ?, ?)'
	).run(reportId, jam.cityId, normalize(jam.address), jam.lat, jam.lon);
	const near = db.prepare<unknown[], Point & { id: number; address: string }>(
		`SELECT jam.id, address, lat, lon FROM jam_geo JOIN jam ON jam.id = jam_geo.id
		WHERE north >= ? AND south <= ? AND east >= ? AND west <= ? AND kind = 'venue'`
	);
	const remove = db.prepare('UPDATE jam SET removed_by = ? WHERE id = ?');
	for (const box of boxesAround(jam, 1))
		for (const other of near.all(box.south, box.north, box.west, box.east))
			if (isClosedPlace(db, jam.cityId, other)) remove.run(reportId, other.id);
	remove.run(reportId, jamId);
}

function suspend(db: Db, reportId: number, userId: number, now: number) {
	db.prepare('UPDATE user SET suspended_by = ? WHERE id = ?').run(reportId, userId);
	const jams = db
		.prepare<[number, number], { id: number }>(
			`SELECT id FROM jam WHERE organizer_id = ? AND EXISTS (
				SELECT 1 FROM occurrence WHERE jam_id = jam.id AND ends_at > ? AND cancelled = 0)`
		)
		.all(userId, now);
	for (const { id } of jams) cancelAll(db, id, now);
	db.prepare(
		`DELETE FROM seat WHERE user_id = ? AND occurrence_id IN (
			SELECT occurrence.id FROM occurrence JOIN jam ON jam.id = jam_id WHERE ends_at > ? AND organizer_id <> ?)`
	).run(userId, now, userId);
	db.prepare('DELETE FROM invite WHERE inviter_id = ? AND used_at IS NULL').run(userId);
}

/** False when it was already decided, it is not theirs to decide, or it needs a rule. */
export const decide = (
	db: Db,
	reportId: number,
	adminId: number,
	action: Action,
	explanation: string,
	rule: Rule | null,
	now = Date.now()
): boolean =>
	db
		.transaction(() => {
			const report = reportById(db, reportId);
			if (!report || !mayDecide(report, adminId) || !actionsFor(report).includes(action))
				return false;
			if (needsRule(action) && !rule) return false;
			const act = () => {
				// The second decision takes the place of the first one.
				db.prepare('UPDATE user SET suspended_by = NULL WHERE suspended_by = ?').run(reportId);
				db.prepare('UPDATE jam SET removed_by = NULL WHERE removed_by = ?').run(reportId);
				db.prepare('DELETE FROM closed_place WHERE report_id = ?').run(reportId);
				db.prepare(
					'INSERT INTO decision (report_id, admin_id, action, rule, explanation, created_at) VALUES (?, ?, ?, ?, ?, ?)'
				).run(reportId, adminId, action, needsRule(action) ? rule : null, explanation, now);
				if (action === 'suspend') suspend(db, reportId, report.person!.id, now);
				if (action === 'withdraw') withdraw(db, reportId, report.jam!.id);
				if (action === 'remove')
					db.prepare('UPDATE jam SET removed_by = ? WHERE id = ?').run(reportId, report.jam!.id);
			};
			// Those who go to a jam taken down, or given back, are told of it. Of a venue that asked
			// not to be listed, nobody is: its jam may go on.
			if (report.jam?.kind === 'user') telling(db, report.jam.id, null, now, act);
			else act();
			return true;
		})
		.immediate();

export const appeal = (
	db: Db,
	reportId: number,
	by: 'reporter' | 'reported',
	text: string,
	now = Date.now()
): boolean =>
	db
		.prepare(
			`UPDATE report SET appeal_by = ?, appeal_text = ?, appeal_at = ? WHERE id = ? AND appeal_at IS NULL
			AND EXISTS (SELECT 1 FROM decision WHERE report_id = report.id)`
		)
		.run(by, text, now, reportId).changes > 0;

export interface Address {
	email: string;
	lang: Lang;
}
export const admins = (db: Db): Address[] =>
	db
		.prepare<[], Address>(
			`SELECT email, lang FROM user WHERE role = 'admin' AND email IS NOT NULL AND suspended_by IS NULL`
		)
		.all();
/** Who is told of a decision, and whether they follow it with a code instead of an account. */
export function told(
	db: Db,
	reportId: number
): (Address & { code: string | null; reported: boolean })[] {
	const row = db
		.prepare<
			[number],
			{
				code: string;
				email: string | null;
				lang: Lang;
				reporter: number | null;
				person: number | null;
			}
		>(
			'SELECT code, email, lang, reporter_id AS reporter, person_id AS person FROM report WHERE id = ?'
		)
		.get(reportId)!;
	const user = db.prepare<[number | null], { email: string | null; lang: Lang }>(
		'SELECT email, lang FROM user WHERE id = ?'
	);
	const list: ReturnType<typeof told> = [];
	if (row.email) list.push({ email: row.email, lang: row.lang, code: row.code, reported: false });
	const reporter = user.get(row.reporter);
	if (reporter?.email)
		list.push({ email: reporter.email, lang: reporter.lang, code: null, reported: false });
	// Whoever was reported is not told of what came to nothing.
	const acted = db
		.prepare(`SELECT 1 FROM decision WHERE report_id = ? AND action <> 'none'`)
		.get(reportId);
	const person = acted ? user.get(row.person) : undefined;
	if (person?.email)
		list.push({ email: person.email, lang: person.lang, code: null, reported: true });
	return list;
}

export const waitingReports = (db: Db, adminId: number): number =>
	allReports(db).filter((r) => mayDecide(r, adminId)).length;

export const cleanReports = (db: Db, now = Date.now()) =>
	db
		.prepare(
			`DELETE FROM report WHERE (SELECT max(created_at) FROM decision WHERE report_id = report.id) < ?
			AND (appeal_at IS NULL OR (SELECT count(*) FROM decision WHERE report_id = report.id) = 2)`
		)
		.run(now - REPORT_KEPT);
