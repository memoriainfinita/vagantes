import type { Lang } from '#lib/keys.ts';
import { NOTICES, type NoticeKind } from '#lib/notices.ts';
import type { Db } from './db.ts';
import type { Letters } from './letters.ts';

const SECOND = 1000;

/** What happened, as numbers and dates: the words are chosen when it leaves. */
export type Notice =
	| { kind: 'reminder'; occurrence: number }
	| {
			kind: 'change';
			jam: number;
			/** Dates that identify each one within its series. */
			cancelled: string[];
			restored: string[];
			moved: string[];
			place: boolean;
			cost: boolean;
	  }
	| {
			kind: 'seat';
			what: 'requested' | 'joined' | 'left' | 'approved' | 'declined' | 'dropped';
			occurrence: number;
			/** Who did it, for whoever organises. */
			who?: number;
	  }
	| { kind: 'free'; occurrence: number }
	| { kind: 'invite'; jam: number }
	| { kind: 'jams'; ids: number[] }
	| { kind: 'chat'; room: number };

interface Options {
	delay?: number;
	/** One with the same key that is still waiting is replaced, so what comes and goes is told once. */
	key?: string;
}

/** Leaves a notice in the queue. Inside the change it tells of, so there is never one without the other. */
export function post(
	db: Db,
	userId: number,
	notice: Notice,
	now: number,
	{ delay = 0, key }: Options = {}
) {
	db.prepare(
		`INSERT INTO notice (user_id, kind, key, data, due_at) VALUES (?, ?, ?, ?, ?)
		ON CONFLICT (user_id, key) DO UPDATE SET data = excluded.data`
	).run(userId, notice.kind, key ?? null, JSON.stringify(notice), now + delay);
}

/** What someone does with a seat waits a little: they may change their mind. */
export const postSeat = (
	db: Db,
	userId: number,
	notice: Omit<Extract<Notice, { kind: 'seat' }>, 'kind'>,
	now: number
) =>
	post(db, userId, { kind: 'seat', ...notice }, now, {
		delay: 30 * SECOND,
		key: `seat:${notice.occurrence}:${notice.who ?? ''}`
	});

/** Time to read it in the app before being told elsewhere. By email, more. */
export function postChat(db: Db, userId: number, room: number, now: number) {
	const reached = db
		.prepare('SELECT 1 FROM push JOIN session ON session.id = session_id WHERE user_id = ?')
		.get(userId);
	post(db, userId, { kind: 'chat', room }, now, {
		delay: (reached ? 10 : 300) * SECOND,
		key: `chat:${room}`
	});
}

/** Emails that are always sent, whatever someone chose. */
export type LetterName = 'replaced' | 'erased' | 'reportWaiting' | 'received' | 'decided';
export type StoredLetter = {
	[Name in LetterName]: { name: Name; about: Parameters<Letters[Name]> };
}[LetterName];
export const postLetter = <Name extends LetterName>(
	db: Db,
	to: { email: string; lang: Lang },
	name: Name,
	...about: Parameters<Letters[Name]>
) =>
	db
		.prepare(`INSERT INTO notice (email, lang, kind, data, due_at) VALUES (?, ?, 'letter', ?, ?)`)
		.run(to.email, to.lang, JSON.stringify({ name, about }), Date.now());

export function wants(db: Db, userId: number): Record<NoticeKind, boolean> {
	const off = db
		.prepare<[number], { kind: string }>('SELECT kind FROM quiet WHERE user_id = ?')
		.all(userId)
		.map((row) => row.kind);
	return Object.fromEntries(NOTICES.map((kind) => [kind, !off.includes(kind)])) as Record<
		NoticeKind,
		boolean
	>;
}
export const setWants = (db: Db, userId: number, wanted: ReadonlySet<string>) =>
	db
		.transaction(() => {
			db.prepare('DELETE FROM quiet WHERE user_id = ?').run(userId);
			const quiet = db.prepare('INSERT INTO quiet VALUES (?, ?)');
			for (const kind of NOTICES) if (!wanted.has(kind)) quiet.run(userId, kind);
		})
		.immediate();
