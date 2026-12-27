import { createI18n, type I18n } from '#lib/i18n/index.ts';
import type { Lang } from '#lib/keys.ts';
import { cityById } from './cities.ts';
import { addDays, localNow } from './dates.ts';
import type { Db } from './db.ts';
import { getJam, type JamDetail } from './jams.ts';
import type { Notice } from './notices.ts';
import { newIn } from './rooms.ts';

const HOUR = 3600;

export interface Written {
	title: string;
	body: string;
	path: string;
	tag: string;
	/** For the email, which has room for them. */
	list?: { text: string; path: string }[];
	/** Seconds after which it is no longer worth receiving. */
	ttl: number;
	urgent?: boolean;
	topic?: string;
	/** `told`: they were already told and have not opened it since. */
	chat?: { room: number; last: number; told: boolean; mail: string };
}

const jamPath = (jam: JamDetail) =>
	`/j/${jam.id}${jam.recurrence ? `?date=${jam.seriesDate}` : ''}`;
const placeOf = (jam: JamDetail) => [jam.address, jam.area].filter(Boolean).join(', ');

/**
 * Puts a notice in words, with what is true now and that person may see. Null when it is no
 * longer worth telling.
 */
export function write(
	db: Db,
	userId: number,
	lang: Lang,
	notice: Notice,
	now: number
): Written | null {
	const i18n = createI18n(() => lang);
	const m = i18n.m.notices;
	const jamOf = (id: number, date?: string) => getJam(db, id, date, userId, now);
	const jamAt = (occurrence: number) => {
		const row = db
			.prepare<[number], { id: number; date: string }>(
				'SELECT jam_id AS id, series_date AS date FROM occurrence WHERE id = ?'
			)
			.get(occurrence);
		return row && jamOf(row.id, row.date);
	};
	const nameOf = (id: number | undefined) =>
		db
			.prepare<[number | undefined], string>('SELECT name FROM user WHERE id = ?')
			.pluck()
			.get(id) || null;

	switch (notice.kind) {
		case 'reminder': {
			const jam = jamAt(notice.occurrence);
			if (!jam || jam.cancelled || jam.now || jam.past) return null;
			if (jam.role !== 'approved' && jam.role !== 'organizer') return null;
			const left = db
				.prepare<[number], number>('SELECT starts_at FROM occurrence WHERE id = ?')
				.pluck()
				.get(notice.occurrence)!;
			return {
				title: jam.title,
				body: `${when(i18n, db, jam, now)}. ${placeOf(jam)}`,
				path: jamPath(jam),
				tag: `jam-${jam.id}-reminder`,
				ttl: (left - now) / 1000,
				urgent: true
			};
		}
		case 'change': {
			const { cancelled, restored, moved } = notice;
			const first = (cancelled[0] ?? moved[0] ?? restored[0]) as string | undefined;
			const jam = jamOf(notice.jam, first) ?? jamOf(notice.jam);
			if (!jam || (jam.blocked && !jam.role)) return null;
			const days = (dates: string[]) =>
				i18n.list(dates.slice(0, 3).map((d) => dayOf(i18n, d))) +
				(dates.length > 3 ? m.andMore(dates.length - 3) : '');
			const parts: string[] = [];
			if (jam.removed) parts.push(i18n.m.jam.removed);
			else if (cancelled.length)
				parts.push(jam.ended ? i18n.m.jam.ended : m.cancelled(days(cancelled)));
			if (restored.length) parts.push(m.restored(days(restored)));
			// Of several, the next one says it all: they keep the same time.
			if (moved.length) {
				const next = moved[0] === jam.seriesDate ? jam : jamOf(jam.id, moved[0]);
				if (next) parts.push(m.moved(when(i18n, db, next, now)));
			}
			if (notice.place) parts.push(m.place(placeOf(jam)));
			if (notice.cost) parts.push(m.cost(i18n.m.costs[jam.cost]));
			if (!parts.length) return null;
			return {
				title: jam.title,
				body: parts.map((p) => `${p}.`).join(' '),
				path: jamPath(jam),
				tag: `jam-${jam.id}-change-${now}`,
				ttl: 72 * HOUR,
				urgent: true
			};
		}
		case 'seat': {
			const jam = jamAt(notice.occurrence);
			if (!jam || jam.past || jam.cancelled) return null;
			const day = dayOf(i18n, jam.starts.slice(0, 10));
			let body: string;
			if (notice.who === undefined) {
				const expected = notice.what === 'approved' ? 'approved' : 'declined';
				if (jam.role !== expected) return null;
				body =
					notice.what === 'approved'
						? m.approved(`${when(i18n, db, jam, now)}. ${placeOf(jam)}`)
						: notice.what === 'declined'
							? m.declined(day)
							: m.dropped(day);
			} else {
				const who = nameOf(notice.who);
				const status = db
					.prepare<[number, number], string>(
						'SELECT status FROM seat WHERE occurrence_id = ? AND user_id = ?'
					)
					.pluck()
					.get(notice.occurrence, notice.who);
				if (!who) return null;
				if (notice.what === 'requested' && status === 'requested') body = m.requested(who, day);
				else if (notice.what === 'joined' && status === 'approved') body = m.joined(who, day);
				else if (notice.what === 'left' && !status) body = m.left(who, day);
				else return null;
			}
			return {
				title: jam.title,
				body,
				path: jamPath(jam),
				tag: `jam-${jam.id}-seat-${notice.who ?? 'you'}`,
				ttl: 48 * HOUR
			};
		}
		case 'free': {
			const jam = jamAt(notice.occurrence);
			if (!jam || jam.past || jam.cancelled || jam.status === 'full' || jam.role) return null;
			return {
				title: jam.title,
				body: m.free(when(i18n, db, jam, now)),
				path: jamPath(jam),
				tag: `jam-${jam.id}-free`,
				ttl: 12 * HOUR,
				urgent: true
			};
		}
		case 'invite': {
			const jam = jamOf(notice.jam);
			if (!jam?.invited || jam.past || jam.cancelled || jam.role) return null;
			const who = nameOf(
				db
					.prepare<[number], number>('SELECT organizer_id FROM jam WHERE id = ?')
					.pluck()
					.get(jam.id)
			);
			return {
				title: jam.title,
				body: m.invited(who ?? '', when(i18n, db, jam, now)),
				path: jamPath(jam),
				tag: `jam-${jam.id}-invite`,
				ttl: 72 * HOUR
			};
		}
		case 'jams': {
			const jams = notice.ids
				.map((id) => jamOf(id))
				.filter((jam) => jam !== undefined)
				.filter((jam) => !jam.past && !jam.cancelled && !jam.hidden && !jam.blocked);
			if (!jams.length) return null;
			const cities = [...new Set(jams.map((jam) => jam.cityId))].map((id) =>
				cityById(db, id, lang)!
			);
			const list = jams.map((jam) => ({
				text: `${jam.title}. ${when(i18n, db, jam, now)}. ${cities.find((c) => c.id === jam.cityId)!.name}`,
				path: jamPath(jam)
			}));
			const [only] = list;
			return {
				title: m.newJams(jams.length, i18n.list(cities.slice(0, 3).map((c) => c.name))),
				body: jams.length === 1 ? only.text : i18n.list(jams.slice(0, 4).map((jam) => jam.title)),
				path:
					jams.length === 1
						? only.path
						: cities.length === 1
							? `/c/${cities[0].slug}?when=month`
							: `/j/${jams[0].id}`,
				tag: 'new-jams',
				list: list.slice(0, 20),
				ttl: 12 * HOUR,
				topic: 'new-jams'
			};
		}
		case 'chat': {
			const found = newIn(db, notice.room, userId);
			if (!found) return null;
			const { name, count, last, told, ofJam } = found;
			return {
				title: name,
				body: count > 1 ? m.messages(count) : ofJam ? `${last.who}: ${last.text}` : last.text,
				path: `/chats/${notice.room}`,
				tag: `chat-${notice.room}`,
				ttl: 24 * HOUR,
				urgent: true,
				topic: `chat-${notice.room}`,
				// Emails can be read on their way, so what was said stays out of them.
				chat: {
					room: notice.room,
					last: last.id,
					told,
					mail: count > 1 ? m.messages(count) : m.message(last.who)
				}
			};
		}
	}
}

const dayOf = (i18n: I18n, day: string) =>
	i18n.date(day, { weekday: 'long', day: 'numeric', month: 'long' });

/** The day and time of a jam, with today and tomorrow by their names. */
function when(i18n: I18n, db: Db, jam: JamDetail, now: number): string {
	const tz = db
		.prepare<[number], string>('SELECT tz FROM city WHERE id = ?')
		.pluck()
		.get(jam.cityId)!;
	const today = localNow(tz, now).slice(0, 10);
	const [day, time] = jam.starts.split('T');
	const m = i18n.m.notices;
	const name = day === today ? m.today : day === addDays(today, 1) ? m.tomorrow : dayOf(i18n, day);
	return m.at(name.charAt(0).toLocaleUpperCase(i18n.lang) + name.slice(1), time);
}
