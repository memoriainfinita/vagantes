import { Temporal } from 'temporal-polyfill';
import type { Recurrence, When } from '#lib/keys.ts';

// Local dates are 'YYYY-MM-DD' and local times 'YYYY-MM-DDTHH:MM', without zone.

export function toInstant(local: string, tz: string): number {
	return Temporal.PlainDateTime.from(local).toZonedDateTime(tz).epochMilliseconds;
}

export function localNow(tz: string, now: number): string {
	return Temporal.Instant.fromEpochMilliseconds(now)
		.toZonedDateTimeISO(tz)
		.toPlainDateTime()
		.toString({ smallestUnit: 'minute' });
}

export function addDays(date: string, days: number): string {
	return Temporal.PlainDate.from(date).add({ days }).toString();
}

/** An end time not later than the start belongs to the next day. */
export function endOf(start: string, endTime: string): string {
	const [date, time] = start.split('T');
	return `${endTime > time ? date : addDays(date, 1)}T${endTime}`;
}

/** First and last local date of a filter, both included. */
export function rangeOf(when: When, today: string): [string, string] {
	if (when === 'today') return [today, today];
	if (when === 'month') return [today, addDays(today, 30)];
	if (when === 'week') return [today, addDays(today, 6)];
	const weekday = Temporal.PlainDate.from(today).dayOfWeek;
	if (weekday === 7) return [today, today];
	const saturday = addDays(today, 6 - weekday);
	return [saturday, addDays(saturday, 1)];
}

function monthly(anchor: Temporal.PlainDate, months: number): string {
	// Same weekday and same week of the month; the fifth one falls back to the last.
	const week = Math.ceil(anchor.day / 7);
	const first = anchor.with({ day: 1 }).add({ months });
	const offset = (anchor.dayOfWeek - first.dayOfWeek + 7) % 7;
	const day = 1 + offset + (week - 1) * 7;
	return first.with({ day: day > first.daysInMonth ? day - 7 : day }).toString();
}

/** Dates of a recurring jam from its first one, within [from, until]. */
export function datesOf(first: string, rule: Recurrence, from: string, until: string): string[] {
	const anchor = Temporal.PlainDate.from(first);
	const start = Temporal.PlainDate.from(from);
	const dates: string[] = [];
	if (rule === 'monthly') {
		const elapsed = (start.year - anchor.year) * 12 + start.month - anchor.month;
		for (let i = Math.max(0, elapsed); ; i++) {
			const date = monthly(anchor, i);
			if (date > until) return dates;
			if (date >= from) dates.push(date);
		}
	}
	const step = rule === 'weekly' ? 7 : 14;
	const elapsed = anchor.until(start, { largestUnit: 'day' }).days;
	let date = anchor.add({ days: Math.max(0, Math.ceil(elapsed / step)) * step });
	while (date.toString() <= until) {
		dates.push(date.toString());
		date = date.add({ days: step });
	}
	return dates;
}
