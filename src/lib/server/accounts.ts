import { createHash, randomBytes, randomInt } from 'node:crypto';
import type { Db } from './db.ts';

const MINUTE = 60_000;
const DAY = 86_400_000;
export const CHALLENGE_LENGTH = 15 * MINUTE;
/** A session ends after this long without being used. */
export const SESSION_LENGTH = 90 * DAY;
export const INVITE_LENGTH = 30 * DAY;
export const NEW_FOR = 30 * DAY;
export const INVITES = 5;
const ATTEMPTS = 5;
export const NAME_LENGTH = 40;

export type Role = 'member' | 'admin';
export type Purpose = 'login' | 'signup' | 'change' | 'unknown' | 'taken';

export interface User {
	id: number;
	name: string;
	email: string;
	role: Role;
	createdAt: number;
}

const token = () => randomBytes(32).toString('base64url');
const hash = (...parts: string[]) =>
	createHash('sha256').update(parts.join(':')).digest('base64url');

export function parseEmail(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const email = value.trim().normalize('NFC').toLowerCase();
	return email.length <= 254 &&
		/^[^\s@<>(),;:"\\]+@[^\s@.<>(),;:"\\]+(\.[^\s@.<>(),;:"\\]+)+$/.test(email)
		? email
		: null;
}

export function parseName(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const name = value.normalize('NFC').trim().replace(/\s+/g, ' ');
	// Control characters and those that reverse the text could disguise a name.
	return name && [...name].length <= NAME_LENGTH && !/[\p{Cc}\p{Bidi_Control}]/u.test(name)
		? name
		: null;
}

const COLUMNS = 'user.id, user.name, user.email, user.role, user.created_at createdAt';
const userByEmail = (db: Db, email: string) =>
	db.prepare<[string], User>(`SELECT ${COLUMNS} FROM user WHERE email = ?`).get(email);

// ---------------------------------------------------------------- challenges

interface Request {
	purpose: Purpose;
	email: string;
	back: string;
	name?: string | null;
	inviteId?: number | null;
	userId?: number | null;
}
interface ChallengeRow {
	id: number;
	purpose: Purpose;
	browser_hash: string;
	code_hash: string;
	attempts: number;
	email: string;
	name: string | null;
	invite_id: number | null;
	user_id: number | null;
	back: string;
}
/** What the browser keeps and what goes in the email. None of it is stored as is. */
export interface Issued {
	purpose: Purpose;
	email: string;
	browser: string;
	code: string;
	link: string;
}

function issue(db: Db, request: Request, now: number): Issued {
	const browser = token();
	const link = token();
	const code = String(randomInt(1_000_000)).padStart(6, '0');
	db.prepare(
		`INSERT INTO challenge
			(purpose, browser_hash, link_hash, code_hash, email, name, invite_id, user_id, back, expires_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
	).run(
		request.purpose,
		hash(browser),
		// A change of email is confirmed in the session that asked for it, so only with the code.
		request.purpose === 'change' ? null : hash(link),
		hash(browser, code),
		request.email,
		request.name ?? null,
		request.inviteId ?? null,
		request.userId ?? null,
		request.back,
		now + CHALLENGE_LENGTH
	);
	return { purpose: request.purpose, email: request.email, browser, code, link };
}

export const startLogin = (db: Db, email: string, back: string, now = Date.now()) =>
	issue(db, { purpose: userByEmail(db, email) ? 'login' : 'unknown', email, back }, now);

export const startSignup = (
	db: Db,
	{ email, name, inviteId }: { email: string; name: string; inviteId: number },
	now = Date.now()
) =>
	issue(
		db,
		userByEmail(db, email)
			? { purpose: 'login', email, back: '/' }
			: { purpose: 'signup', email, name, inviteId, back: '/' },
		now
	);

export const startChange = (db: Db, user: User, email: string, now = Date.now()) =>
	issue(
		db,
		{
			purpose: userByEmail(db, email) ? 'taken' : 'change',
			email,
			userId: user.id,
			back: '/account'
		},
		now
	);

const byBrowser = (db: Db, browser: string, now: number) =>
	db
		.prepare<[string, number], ChallengeRow>(
			'SELECT * FROM challenge WHERE browser_hash = ? AND expires_at > ?'
		)
		.get(hash(browser), now);

/** The email a browser is waiting to confirm. */
export const pendingEmail = (db: Db, browser: string, now = Date.now()) =>
	byBrowser(db, browser, now)?.email ?? null;

/** Replaces a pending challenge with a new one for the same thing. */
export const reissue = (db: Db, browser: string, now = Date.now()): Issued | null =>
	db
		.transaction(() => {
			const old = byBrowser(db, browser, now);
			if (!old) return null;
			db.prepare('DELETE FROM challenge WHERE id = ?').run(old.id);
			return issue(db, { ...old, inviteId: old.invite_id, userId: old.user_id }, now);
		})
		.immediate();

/** Who a link belongs to, to show it before the button is pressed. */
export function linkEmail(db: Db, link: string, now = Date.now()): string | null {
	return (
		db
			.prepare<[string, number], { email: string }>(
				`SELECT email FROM challenge
				WHERE link_hash = ? AND expires_at > ? AND purpose IN ('login', 'signup')`
			)
			.get(hash(link), now)?.email ?? null
	);
}

export interface Confirmed {
	back: string;
	/** Token of the new session. Absent after a change of email. */
	session?: string;
	/** Address that stops being the one of the account. */
	replaced?: string;
}

function finish(
	db: Db,
	row: ChallengeRow,
	{ userId, device }: Context,
	now: number
): Confirmed | null {
	db.prepare('DELETE FROM challenge WHERE id = ?').run(row.id);
	const existing = userByEmail(db, row.email);
	if (row.purpose === 'change') {
		if (existing || row.user_id === null || row.user_id !== userId) return null;
		const { email } = db
			.prepare<[number], { email: string }>('SELECT email FROM user WHERE id = ?')
			.get(userId)!;
		db.prepare('UPDATE user SET email = ? WHERE id = ?').run(row.email, userId);
		return { back: row.back, replaced: email };
	}
	let id = existing?.id;
	if (row.purpose === 'signup' && id === undefined) {
		const invite = db
			.prepare<[number, number | null, number], { role: Role }>(
				`UPDATE invite SET used_at = ? WHERE id = ? AND used_at IS NULL AND expires_at > ?
				RETURNING role`
			)
			.get(now, row.invite_id, now);
		if (!invite) return null;
		id = Number(
			db
				.prepare('INSERT INTO user (name, email, role, created_at) VALUES (?, ?, ?, ?)')
				.run(row.name, row.email, invite.role, now).lastInsertRowid
		);
	}
	if (id === undefined) return null;
	return { back: row.back, session: openSession(db, id, device, now) };
}

interface Context {
	/** Who is signed in where it is confirmed. */
	userId: number | null;
	device: string;
}

export const confirmCode = (
	db: Db,
	browser: string,
	code: string,
	context: Context,
	now = Date.now()
): Confirmed | null =>
	db
		.transaction(() => {
			const row = byBrowser(db, browser, now);
			if (!row || row.attempts >= ATTEMPTS) return null;
			db.prepare('UPDATE challenge SET attempts = attempts + 1 WHERE id = ?').run(row.id);
			if (hash(browser, code) !== row.code_hash) return null;
			if (row.purpose === 'unknown' || row.purpose === 'taken') return null;
			return finish(db, row, context, now);
		})
		.immediate();

export const confirmLink = (db: Db, link: string, context: Context, now = Date.now()) =>
	db
		.transaction(() => {
			const row = db
				.prepare<[string, number], ChallengeRow>(
					`SELECT * FROM challenge
					WHERE link_hash = ? AND expires_at > ? AND purpose IN ('login', 'signup')`
				)
				.get(hash(link), now);
			return row ? finish(db, row, context, now) : null;
		})
		.immediate();

// ------------------------------------------------------------------ sessions

function openSession(db: Db, userId: number, device: string, now: number): string {
	const value = token();
	db.prepare(
		'INSERT INTO session (token_hash, user_id, device, created_at, seen_at) VALUES (?, ?, ?, ?, ?)'
	).run(hash(value), userId, device, now, now);
	return value;
}

export interface Current {
	user: User;
	sessionId: number;
	/** True when its end was moved further away, so the cookie must be too. */
	renewed: boolean;
	/** After a report. They can still see why, appeal, and take or erase their data. */
	suspended: boolean;
	lang: string;
}

export function readSession(db: Db, value: string, now = Date.now()): Current | null {
	const row = db
		.prepare<
			[string, number],
			User & { sessionId: number; seenAt: number; suspended: number; lang: string }
		>(
			`SELECT ${COLUMNS}, suspended_by IS NOT NULL suspended, lang, session.id sessionId, session.seen_at seenAt
			FROM session JOIN user ON user.id = session.user_id
			WHERE token_hash = ? AND seen_at > ?`
		)
		.get(hash(value), now - SESSION_LENGTH);
	if (!row) return null;
	const { sessionId, seenAt, suspended, lang, ...user } = row;
	// Once a day is enough, and most requests stay without writing.
	const renewed = now - seenAt > DAY;
	if (renewed) db.prepare('UPDATE session SET seen_at = ? WHERE id = ?').run(now, sessionId);
	return { user, sessionId, renewed, suspended: suspended === 1, lang };
}

export const setLang = (db: Db, userId: number, lang: string) =>
	db.prepare('UPDATE user SET lang = ? WHERE id = ?').run(lang, userId);

export interface SessionInfo {
	id: number;
	device: string;
	seenAt: number;
}
export const listSessions = (db: Db, userId: number, now = Date.now()) =>
	db
		.prepare<[number, number], SessionInfo>(
			`SELECT id, device, seen_at seenAt FROM session
			WHERE user_id = ? AND seen_at > ? ORDER BY seen_at DESC, id DESC`
		)
		.all(userId, now - SESSION_LENGTH);

export const closeSession = (db: Db, userId: number, id: number) =>
	db.prepare('DELETE FROM session WHERE user_id = ? AND id = ?').run(userId, id).changes > 0;

export const closeOtherSessions = (db: Db, userId: number, keep: number) =>
	db.prepare('DELETE FROM session WHERE user_id = ? AND id <> ?').run(userId, keep).changes;

// --------------------------------------------------------------- invitations

export interface Invite {
	id: number;
	code: string;
	expiresAt: number;
}

export const isNew = (user: User, now = Date.now()) => now - user.createdAt < NEW_FOR;

/** How many people someone may still invite. Null is without limit. */
export function invitesLeft(db: Db, user: User, now = Date.now()): number | null {
	if (user.role === 'admin') return null;
	if (isNew(user, now)) return 0;
	const { n } = db
		.prepare<[number, number], { n: number }>(
			`SELECT count(*) n FROM invite
			WHERE inviter_id = ? AND (used_at IS NOT NULL OR expires_at > ?)`
		)
		.get(user.id, now)!;
	return Math.max(0, INVITES - n);
}

/** Without `user`, it comes from whoever runs the instance. */
export const createInvite = (
	db: Db,
	{ user, role = 'member' }: { user?: User; role?: Role },
	now = Date.now()
): string | null =>
	db
		.transaction(() => {
			if (user && invitesLeft(db, user, now) === 0) return null;
			const code = randomBytes(16).toString('base64url');
			db.prepare(
				'INSERT INTO invite (code, inviter_id, role, created_at, expires_at) VALUES (?, ?, ?, ?, ?)'
			).run(code, user?.id ?? null, role, now, now + INVITE_LENGTH);
			return code;
		})
		.immediate();

export const openInvites = (db: Db, userId: number, now = Date.now()) =>
	db
		.prepare<[number, number], Invite>(
			`SELECT id, code, expires_at expiresAt FROM invite
			WHERE inviter_id = ? AND used_at IS NULL AND expires_at > ? ORDER BY id DESC`
		)
		.all(userId, now);

export const cancelInvite = (db: Db, userId: number, id: number) =>
	db
		.prepare('DELETE FROM invite WHERE inviter_id = ? AND id = ? AND used_at IS NULL')
		.run(userId, id).changes > 0;

export const readInvite = (db: Db, code: string, now = Date.now()) =>
	db
		.prepare<[string, number], { id: number; inviter: string | null }>(
			`SELECT invite.id, user.name inviter FROM invite LEFT JOIN user ON user.id = inviter_id
			WHERE code = ? AND used_at IS NULL AND expires_at > ?`
		)
		.get(code, now) ?? null;

/** Removes what has expired, names and addresses never confirmed included. */
export function cleanAccounts(db: Db, now = Date.now()) {
	db.prepare('DELETE FROM challenge WHERE expires_at <= ?').run(now);
	db.prepare('DELETE FROM session WHERE seen_at <= ?').run(now - SESSION_LENGTH);
	db.prepare('DELETE FROM invite WHERE used_at IS NULL AND expires_at <= ?').run(now);
}
