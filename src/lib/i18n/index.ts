import { createContext } from 'svelte';
import { SPOKEN, type Lang, type Recurrence } from '#lib/keys.ts';
import { RULES, type Rule } from '#lib/reports.ts';
import { en } from './en.ts';
import { es, type Messages } from './es.ts';

const MESSAGES: Record<Lang, Messages> = { es, en };

export interface I18n {
	readonly lang: Lang;
	readonly m: Messages;
	/** Formats a local 'YYYY-MM-DD', whatever the zone of the browser. */
	date(day: string, options: Intl.DateTimeFormatOptions): string;
	/** Weekday and number, as in 'Monday 28'. Asked for together, English gives '28 Monday'. */
	weekday(day: string, width?: 'long' | 'short'): string;
	list(items: string[]): string;
	/** Keys with their names, in alphabetical order. */
	byName(keys: readonly string[], names: Record<string, string>): (readonly [string, string])[];
	/** From one day to another, without repeating the month. */
	range(first: string, last: string): string;
	country(code: string): string;
	/** Names of the languages people can say they speak. */
	readonly spoken: Record<string, string>;
	language(code: string): string;
	ago(from: number, now: number): string;
	/** The time of something, with its day when it is not today. */
	moment(at: number, now: number, timeZone: string): string;
	recurrence(rule: Recurrence, day: string): string;
	/** A rule of the instance with its number. */
	rule(key: Rule): string;
}

export const capital = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);

/** `lang` is a function so that everything reading it follows a change of language. */
export function createI18n(lang: () => Lang): I18n {
	const date: I18n['date'] = (day, options) =>
		new Intl.DateTimeFormat(lang(), { ...options, timeZone: 'UTC' }).format(
			new Date(`${day}T12:00Z`)
		);
	return {
		get lang() {
			return lang();
		},
		get m() {
			return MESSAGES[lang()];
		},
		get spoken() {
			const names = new Intl.DisplayNames(lang(), { type: 'language' });
			return Object.fromEntries(SPOKEN.map((key) => [key, capital(names.of(key) ?? key)]));
		},
		date,
		weekday: (day, width = 'long') => `${date(day, { weekday: width })} ${Number(day.slice(8))}`,
		list: (items) => new Intl.ListFormat(lang()).format(items),
		byName: (keys, names) =>
			keys
				.map((key) => [key, names[key]] as const)
				.sort((a, b) => a[1].localeCompare(b[1], lang())),
		range: (first, last) =>
			new Intl.DateTimeFormat(lang(), {
				day: 'numeric',
				month: 'long',
				timeZone: 'UTC'
			}).formatRange(new Date(`${first}T12:00Z`), new Date(`${last}T12:00Z`)),
		country: (code) => new Intl.DisplayNames(lang(), { type: 'region' }).of(code) ?? code,
		language: (code) => new Intl.DisplayNames(lang(), { type: 'language' }).of(code) ?? code,
		ago(from, now) {
			const days = Math.round((from - now) / 86_400_000);
			const relative = new Intl.RelativeTimeFormat(lang(), { numeric: 'auto' });
			if (days > -14) return relative.format(days, 'day');
			if (days > -60) return relative.format(Math.round(days / 7), 'week');
			return relative.format(Math.round(days / 30), 'month');
		},
		moment(at, now, timeZone) {
			const day = (time: number) => new Intl.DateTimeFormat('en-CA', { timeZone }).format(time);
			return new Intl.DateTimeFormat(lang(), {
				hour: '2-digit',
				minute: '2-digit',
				hourCycle: 'h23',
				...(day(at) !== day(now) && { day: 'numeric', month: 'long' }),
				timeZone
			}).format(at);
		},
		recurrence: (rule, day) =>
			MESSAGES[lang()].recurrences[rule](
				date(day, { weekday: 'long' }),
				Math.ceil(Number(day.slice(8)) / 7)
			),
		rule: (key) => `${RULES.indexOf(key) + 1}. ${MESSAGES[lang()].rules.list[key].name}`
	};
}

export const [getI18n, setI18n] = createContext<I18n>();
