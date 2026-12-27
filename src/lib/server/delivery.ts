import { createI18n } from '#lib/i18n/index.ts';
import type { Lang } from '#lib/keys.ts';
import type { Db } from './db.ts';
import { tellNewJams } from './follows.ts';
import { letters } from './letters.ts';
import { sendMail, type Letter } from './mail.ts';
import { write, type Written } from './notice-text.ts';
import { post, wants, type Notice, type StoredLetter } from './notices.ts';
import { sendPush, subscriptionsOf } from './push.ts';
import { markTold } from './rooms.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const BATCH = 20;
/** How long to wait after each failure. After the last one it is given up. */
const WAITS = [1, 5, 30, 120, 480].map((minutes) => minutes * MINUTE);
/** While one is being sent. If the process ends halfway, it is tried again after this. */
const LEASE = 5 * MINUTE;

/** Leaves the reminders of a day and of two hours before, each one once. */
export const remind = (db: Db, now: number) =>
	db
		.transaction(() => {
			const due = db.prepare<unknown[], { occurrence: number; user: number; late: number }>(
				`SELECT occurrence_id AS occurrence, user_id AS user, seat.created_at > starts_at - @before AS late
				FROM occurrence JOIN seat ON occurrence_id = occurrence.id JOIN jam ON jam.id = jam_id
				WHERE starts_at > @now AND starts_at <= @now + @before AND cancelled = 0 AND removed_by IS NULL
					AND status = 'approved' AND reminded < @turn`
			);
			const done = db.prepare(
				'UPDATE seat SET reminded = ? WHERE occurrence_id = ? AND user_id = ?'
			);
			// The nearest first: with less than two hours left, the one of the day before is not needed.
			for (const [turn, before] of [
				[2, 2 * HOUR],
				[1, 24 * HOUR]
			])
				for (const { occurrence, user, late } of due.all({ now, before, turn })) {
					// Whoever has just joined already knows.
					if (!late)
						post(db, user, { kind: 'reminder', occurrence }, now, {
							key: `reminder:${occurrence}`
						});
					done.run(turn, occurrence, user);
				}
		})
		.immediate();

/** Seats given up in jams that were full, which the database writes down by itself. */
export const tellFreed = (db: Db, now: number) =>
	db
		.transaction(() => {
			const savers = db
				.prepare<[number], { occurrence: number; user: number }>(
					`SELECT occurrence.id AS occurrence, saved.user_id AS user FROM freed
					JOIN occurrence ON occurrence.id = occurrence_id JOIN saved ON saved.jam_id = occurrence.jam_id
					JOIN jam ON jam.id = occurrence.jam_id
					WHERE starts_at > ? AND cancelled = 0 AND saved.user_id IS NOT freed.user_id AND NOT EXISTS (
						SELECT 1 FROM seat WHERE occurrence_id = occurrence.id AND user_id = saved.user_id)
					AND NOT EXISTS (SELECT 1 FROM block WHERE (user_id = organizer_id AND other_id = saved.user_id)
						OR (user_id = saved.user_id AND other_id = organizer_id))`
				)
				.all(now);
			for (const { occurrence, user } of savers)
				post(db, user, { kind: 'free', occurrence }, now, { key: `free:${occurrence}` });
			db.prepare('DELETE FROM freed').run();
		})
		.immediate();

interface Row {
	id: number;
	user_id: number | null;
	email: string | null;
	lang: Lang;
	data: string;
	tries: number;
}

export interface Ways {
	mail(this: void, to: string, letter: Letter): Promise<void>;
	push: typeof sendPush;
}

/** Sends what is due. What fails stays in the queue and is tried again later. */
export async function deliver(
	db: Db,
	origin: string,
	now = Date.now(),
	ways: Ways = { mail: sendMail, push: sendPush }
): Promise<number> {
	const rows = db
		.transaction(() => {
			const due = db
				.prepare<[number, number], Row>(
					`SELECT notice.id, user_id, coalesce(user.email, notice.email) AS email,
						coalesce(user.lang, notice.lang) AS lang, data, tries
					FROM notice LEFT JOIN user ON user.id = user_id WHERE due_at <= ? ORDER BY due_at LIMIT ?`
				)
				.all(now, BATCH);
			// Without its key, what happens while it is being sent makes a new one.
			const take = db.prepare('UPDATE notice SET key = NULL, due_at = ? WHERE id = ?');
			for (const { id } of due) take.run(now + LEASE, id);
			return due;
		})
		.immediate();
	await Promise.all(
		rows.map(async (row) => {
			let sent = false;
			try {
				sent =
					row.user_id === null
						? await sendLetter(row, ways)
						: await sendNotice(db, row, origin, now, ways);
			} catch (error) {
				console.error('Notice could not be sent:', error);
			}
			if (!db.open) return;
			if (sent || row.tries >= WAITS.length)
				db.prepare('DELETE FROM notice WHERE id = ?').run(row.id);
			else
				db.prepare('UPDATE notice SET tries = tries + 1, due_at = ? WHERE id = ?').run(
					now + WAITS[row.tries],
					row.id
				);
		})
	);
	return rows.length;
}

async function sendLetter({ email, lang, data }: Row, ways: Ways) {
	const { name, about } = JSON.parse(data) as StoredLetter;
	const compose = letters[lang][name] as (...about: unknown[]) => Letter;
	await ways.mail(email!, compose(...about));
	return true;
}

/** True when there is nothing left to do with it: it was sent, or it is no longer worth it. */
async function sendNotice(db: Db, row: Row, origin: string, now: number, ways: Ways) {
	const user = row.user_id!;
	const notice = JSON.parse(row.data) as Notice;
	const suspended = db
		.prepare('SELECT 1 FROM user WHERE id = ? AND suspended_by IS NOT NULL')
		.get(user);
	if (suspended || !wants(db, user)[notice.kind]) return true;
	const written = write(db, user, row.lang, notice, now);
	if (!written) return true;
	const devices = subscriptionsOf(db, user);
	if (devices.length) {
		const { title, body, path, tag, ttl, urgent, topic } = written;
		const payload = { title, body, path, tag, lang: row.lang };
		const results = await Promise.all(
			devices.map((device) => ways.push(db, device, payload, { ttl, urgent, topic }, origin))
		);
		if (results.includes('sent')) {
			if (written.chat) markTold(db, user, written.chat);
			return true;
		}
		// A service that is down gets another chance before writing by email.
		if (results.includes('failed') && row.tries < 2) return false;
	}
	// By email, a chat is told once until it is opened.
	if (!row.email || written.chat?.told) return true;
	await ways.mail(row.email, asLetter(written, row.lang, origin));
	if (written.chat) markTold(db, user, written.chat);
	return true;
}

function asLetter({ title, body, path, list, chat }: Written, lang: Lang, origin: string): Letter {
	const m = createI18n(() => lang).m.notices;
	const text = list
		? list.map((item) => `${item.text}\n${origin}${item.path}`)
		: [chat?.mail ?? body, origin + path];
	return {
		subject: chat ? m.mailChat(title) : list ? title : m.mailSubject(title),
		text: [...text, `${m.mailWhy}\n${origin}/account/notices`].join('\n\n') + '\n'
	};
}

/** Every few seconds what is due; every minute, what the clock brings. Returns how to stop it. */
export function startDelivery(db: () => Db, origin: string): () => void {
	let busy = false;
	let stopped = false;
	let looked = 0;
	const turn = async () => {
		if (busy || stopped) return;
		busy = true;
		try {
			const now = Date.now();
			if (now - looked >= MINUTE) {
				looked = now;
				remind(db(), now);
				tellNewJams(db(), now);
			}
			tellFreed(db(), now);
			let sent = BATCH;
			while (!stopped && sent === BATCH) sent = await deliver(db(), origin);
		} catch (error) {
			console.error('Notices:', error);
		} finally {
			busy = false;
		}
	};
	const timer = setInterval(() => void turn(), 3000);
	timer.unref();
	return () => {
		stopped = true;
		clearInterval(timer);
	};
}
