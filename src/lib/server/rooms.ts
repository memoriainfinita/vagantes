import { NEW_CHATS } from '#lib/chat.ts';
import type { Db } from './db.ts';
import { postChat } from './notices.ts';

const DAY = 86_400_000;
/** The chat of a jam is erased this long after its last date. */
export const KEPT_FOR = 30 * DAY;
const PAGE = 50;

/** Those who go to a jam share its chat, from the moment they are in. */
export function enterRoom(db: Db, jamId: number, userId: number, now = Date.now()) {
	db.prepare(
		`INSERT OR IGNORE INTO room (jam_id, created_at) SELECT id, ? FROM jam WHERE id = ? AND kind = 'user'`
	).run(now, jamId);
	db.prepare(
		`INSERT OR IGNORE INTO member (room_id, user_id, since, read_id)
		SELECT id, @user, last, last FROM (
			SELECT id, coalesce((SELECT max(id) FROM message WHERE room_id = room.id), 0) AS last
			FROM room WHERE jam_id = @jam)`
	).run({ user: userId, jam: jamId });
}

export const leaveRoom = (db: Db, jamId: number, userId: number) =>
	db
		.prepare(
			'DELETE FROM member WHERE user_id = ? AND room_id = (SELECT id FROM room WHERE jam_id = ?)'
		)
		.run(userId, jamId);

/** After giving up a date: whoever has no other to come leaves the chat. */
export const leaveIfOut = (db: Db, jamId: number, userId: number, now = Date.now()) => {
	const goes = db
		.prepare(
			`SELECT 1 FROM seat JOIN occurrence ON occurrence.id = occurrence_id
			WHERE jam_id = ? AND user_id = ? AND status = 'approved' AND ends_at > ?`
		)
		.get(jamId, userId, now);
	if (!goes) leaveRoom(db, jamId, userId);
};

/** They have shared a jam, or will. */
export const played = (db: Db, a: number, b: number): boolean =>
	db
		.prepare(
			`SELECT 1 FROM seat x JOIN seat y ON y.occurrence_id = x.occurrence_id
			WHERE x.user_id = ? AND y.user_id = ? AND x.status = 'approved' AND y.status = 'approved'`
		)
		.get(a, b) !== undefined;

// What someone may see of the chats they are in. Needs @user, and 'm' as their membership.
const VISIBLE = `msg.room_id = m.room_id AND msg.id > m.since
	AND msg.user_id NOT IN (SELECT other_id FROM block WHERE user_id = @user)`;
const NOT_BLOCKED = `(r.jam_id IS NOT NULL OR NOT EXISTS (
	SELECT 1 FROM block WHERE user_id = @user AND other_id IN (r.low_id, r.high_id)))`;

export interface RoomInfo {
	id: number;
	/** The jam it belongs to. Null between two people. */
	jamId: number | null;
	otherId: number | null;
	/** The jam, or the other person. */
	name: string;
	muted: boolean;
}
export interface RoomCard extends RoomInfo {
	last: { who: string; mine: boolean; text: string; at: number };
	unread: number;
}
const MINE = `r.id, r.jam_id AS jamId, other.id AS otherId, coalesce(jam.title, other.name) AS name, m.muted
	FROM member m JOIN room r ON r.id = m.room_id LEFT JOIN jam ON jam.id = r.jam_id
		LEFT JOIN user other ON other.id = CASE WHEN r.low_id = @user THEN r.high_id ELSE r.low_id END
	WHERE m.user_id = @user`;
const ROOM = `${MINE} AND ${NOT_BLOCKED}`;
type InfoRow = Omit<RoomInfo, 'muted'> & { muted: number };

/** The chats of someone that have messages, the latest first. */
export function roomsOf(db: Db, userId: number): RoomCard[] {
	type Row = InfoRow & { lastId: number | null; unread: number };
	const message = db.prepare<[number], { userId: number; who: string; text: string; at: number }>(
		`SELECT user_id AS userId, name AS who, text, message.created_at AS at
		FROM message JOIN user ON user.id = user_id WHERE message.id = ?`
	);
	return db
		.prepare<unknown[], Row>(
			`SELECT (SELECT max(msg.id) FROM message msg WHERE ${VISIBLE}) AS lastId,
				(SELECT count(*) FROM message msg WHERE ${VISIBLE} AND msg.id > m.read_id AND msg.user_id <> @user) AS unread,
				${ROOM}`
		)
		.all({ user: userId })
		.filter((row) => row.lastId !== null)
		.sort((a, b) => b.lastId! - a.lastId!)
		.map(({ lastId, muted, ...row }) => {
			const { userId: author, ...last } = message.get(lastId!)!;
			return { ...row, muted: muted === 1, last: { ...last, mine: author === userId } };
		});
}

/** Chats with something new, leaving out the silenced ones and the one that is open. */
export const unreadRooms = (db: Db, userId: number, open = 0): number =>
	db
		.prepare<unknown[], { n: number }>(
			`SELECT count(*) AS n FROM member m JOIN room r ON r.id = m.room_id
			WHERE m.user_id = @user AND m.muted = 0 AND r.id <> @open AND ${NOT_BLOCKED} AND EXISTS (
				SELECT 1 FROM message msg WHERE ${VISIBLE} AND msg.id > m.read_id AND msg.user_id <> @user)`
		)
		.get({ user: userId, open })!.n;

/** What someone has not read in a chat, to tell them. Undefined when nothing, or it is silenced. */
export function newIn(db: Db, roomId: number, userId: number) {
	const room = db
		.prepare<unknown[], InfoRow & { told: number; read: number }>(
			`SELECT m.told, m.read_id AS read, ${ROOM} AND r.id = @room AND m.muted = 0`
		)
		.get({ user: userId, room: roomId });
	if (!room) return undefined;
	const messages = db
		.prepare<unknown[], { id: number; who: string; text: string }>(
			`SELECT msg.id, user.name AS who, substr(msg.text, 1, 200) AS text
			FROM member m JOIN message msg ON ${VISIBLE} JOIN user ON user.id = msg.user_id
			WHERE m.room_id = @room AND m.user_id = @user AND msg.id > m.read_id AND msg.user_id <> @user
			ORDER BY msg.id DESC`
		)
		.all({ user: userId, room: roomId });
	if (!messages.length) return undefined;
	return {
		name: room.name,
		ofJam: room.jamId !== null,
		count: messages.length,
		last: messages[0],
		told: room.told > room.read
	};
}
export const markTold = (db: Db, userId: number, { room, last }: { room: number; last: number }) =>
	db
		.prepare('UPDATE member SET told = ? WHERE room_id = ? AND user_id = ?')
		.run(last, room, userId);

export interface Message {
	id: number;
	userId: number;
	who: string;
	mine: boolean;
	text: string;
	at: number;
}
/** Why someone cannot write now. 'wait' is until the other person answers. */
export type Refusal = 'wait' | 'closed' | 'tooMany';
export interface Room extends RoomInfo {
	messages: Message[];
	/** There are more before the first one shown. */
	older: boolean;
	refusal: Refusal | null;
}

/**
 * Undefined when it does not exist or they are not in it. `everyone` includes those they blocked,
 * to be able to report them.
 */
export function readRoom(
	db: Db,
	roomId: number,
	userId: number,
	{ before, everyone = false }: { before?: number; everyone?: boolean } = {},
	now = Date.now()
): Room | undefined {
	const row = db
		.prepare<unknown[], InfoRow>(`SELECT ${everyone ? MINE : ROOM} AND r.id = @room`)
		.get({ user: userId, room: roomId });
	if (!row) return undefined;
	const messages = db
		.prepare<unknown[], Omit<Message, 'mine'>>(
			`SELECT msg.id, msg.user_id AS userId, user.name AS who, msg.text, msg.created_at AS at
			FROM member m JOIN message msg ON ${everyone ? 'msg.room_id = m.room_id AND msg.id > m.since' : VISIBLE} JOIN user ON user.id = msg.user_id
			WHERE m.room_id = @room AND m.user_id = @user AND msg.id < @before ORDER BY msg.id DESC LIMIT ${PAGE + 1}`
		)
		.all({ user: userId, room: roomId, before: before ?? Number.MAX_SAFE_INTEGER });
	return {
		...row,
		muted: row.muted === 1,
		older: messages.length > PAGE,
		messages: messages
			.slice(0, PAGE)
			.reverse()
			.map((message) => ({ ...message, mine: message.userId === userId })),
		refusal: row.otherId === null ? null : refusalTo(db, userId, row.otherId, now)
	};
}

export const markRead = (db: Db, roomId: number, userId: number) =>
	db
		.prepare(
			`UPDATE member SET read_id = last FROM (SELECT max(id) AS last FROM message WHERE room_id = @room)
			WHERE room_id = @room AND user_id = @user AND last > read_id`
		)
		.run({ room: roomId, user: userId }).changes > 0;

const pair = (a: number, b: number) => [Math.min(a, b), Math.max(a, b)] as const;
export const roomWith = (db: Db, userId: number, otherId: number): number | undefined =>
	db
		.prepare<[number, number], { id: number }>(
			'SELECT id FROM room WHERE low_id = ? AND high_id = ?'
		)
		.get(...pair(userId, otherId))?.id;
export const roomOfJam = (db: Db, jamId: number, userId: number): number | undefined =>
	db
		.prepare<[number, number], { id: number }>(
			'SELECT id FROM room JOIN member ON room_id = id WHERE jam_id = ? AND user_id = ?'
		)
		.get(jamId, userId)?.id;

/** To someone they have not played with, one message until there is an answer. */
export function refusalTo(
	db: Db,
	userId: number,
	otherId: number,
	now = Date.now()
): Refusal | null {
	const open = db
		.prepare(
			`SELECT 1 FROM user WHERE id = @other AND id <> @user AND name <> '' AND suspended_by IS NULL
			AND NOT EXISTS (SELECT 1 FROM block WHERE (user_id = @user AND other_id = @other)
				OR (user_id = @other AND other_id = @user))`
		)
		.get({ user: userId, other: otherId });
	if (!open) return 'closed';
	const room = roomWith(db, userId, otherId);
	const wrote = db.prepare('SELECT 1 FROM message WHERE room_id = ? AND user_id = ? LIMIT 1');
	if ((room && wrote.get(room, otherId)) || played(db, userId, otherId)) return null;
	if (room && wrote.get(room, userId)) return 'wait';
	const started = db
		.prepare<[number, number], { n: number }>(
			'SELECT count(*) AS n FROM room WHERE started_by = ? AND created_at > ?'
		)
		.get(userId, now - DAY)!.n;
	return !room && started >= NEW_CHATS ? 'tooMany' : null;
}

/** `heard` are those who may see it, whoever writes included. */
export type Sent =
	{ room: number; heard: number[]; refusal?: never } | { refusal: Refusal; room?: never };
export const send = (
	db: Db,
	userId: number,
	to: { room: number } | { person: number },
	text: string,
	now = Date.now()
): Sent =>
	db
		.transaction((): Sent => {
			let room: number;
			if ('room' in to) {
				const found = db
					.prepare<unknown[], InfoRow>(`SELECT ${ROOM} AND r.id = @room`)
					.get({ user: userId, room: to.room });
				if (!found) return { refusal: 'closed' };
				const refusal = found.otherId === null ? null : refusalTo(db, userId, found.otherId, now);
				if (refusal) return { refusal };
				room = found.id;
			} else {
				const refusal = refusalTo(db, userId, to.person, now);
				if (refusal) return { refusal };
				const existing = roomWith(db, userId, to.person);
				room =
					existing ??
					Number(
						db
							.prepare(
								'INSERT INTO room (low_id, high_id, started_by, created_at) VALUES (?, ?, ?, ?)'
							)
							.run(...pair(userId, to.person), userId, now).lastInsertRowid
					);
				if (existing === undefined)
					for (const id of [userId, to.person])
						db.prepare('INSERT INTO member (room_id, user_id) VALUES (?, ?)').run(room, id);
			}
			const { lastInsertRowid } = db
				.prepare('INSERT INTO message (room_id, user_id, text, created_at) VALUES (?, ?, ?, ?)')
				.run(room, userId, text, now);
			db.prepare('UPDATE member SET read_id = ? WHERE room_id = ? AND user_id = ?').run(
				lastInsertRowid,
				room,
				userId
			);
			const heard = db
				.prepare<[number, number], { id: number }>(
					`SELECT user_id AS id FROM member WHERE room_id = ? AND NOT EXISTS (
						SELECT 1 FROM block WHERE block.user_id = member.user_id AND other_id = ?)`
				)
				.all(room, userId)
				.map((m) => m.id);
			for (const id of heard) if (id !== userId) postChat(db, id, room, now);
			return { room, heard };
		})
		.immediate();

export const setMuted = (db: Db, roomId: number, userId: number, muted: boolean) =>
	db
		.prepare('UPDATE member SET muted = ? WHERE room_id = ? AND user_id = ?')
		.run(muted ? 1 : 0, roomId, userId);

/** Erases the chats of jams that ended a while ago, and takes out of the rest who no longer goes. */
export const cleanRooms = (db: Db, now = Date.now()) =>
	db
		.transaction(() => {
			db.prepare(
				`DELETE FROM room WHERE jam_id IS NOT NULL AND NOT EXISTS (
					SELECT 1 FROM occurrence WHERE occurrence.jam_id = room.jam_id AND ends_at > ?)`
			).run(now - KEPT_FOR);
			db.prepare(
				`DELETE FROM member WHERE room_id IN (SELECT id FROM room WHERE jam_id IS NOT NULL) AND NOT EXISTS (
					SELECT 1 FROM seat JOIN occurrence ON occurrence.id = occurrence_id JOIN room ON room.jam_id = occurrence.jam_id
					WHERE room.id = member.room_id AND seat.user_id = member.user_id AND status = 'approved' AND ends_at > ?)`
			).run(now - KEPT_FOR);
		})
		.immediate();
