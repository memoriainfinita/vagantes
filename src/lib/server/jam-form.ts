import { kmBetween, type Point } from '#lib/grid.ts';
import {
	ADDRESS_LENGTH,
	AREA_LENGTH,
	DESCRIPTION_LENGTH,
	MAX_KM_FROM_CITY,
	MAX_SEATS,
	TITLE_LENGTH,
	parsePoint,
	writePoint,
	type JamProblems,
	type JamValues
} from '#lib/jam-form.ts';
import {
	COSTS,
	EQUIPMENT,
	GENRES,
	INSTRUMENTS,
	LEVELS,
	RECURRENCES,
	SPOKEN,
	oneOf
} from '#lib/keys.ts';
import { addDays, localNow } from './dates.ts';
import type { JamData } from './editing.ts';
import { textOf } from './form.ts';
import { timesOf } from './jams.ts';

export function readValues(form: FormData): JamValues {
	const all = (name: string) => [
		...new Set(form.getAll(name).filter((v) => typeof v === 'string'))
	];
	// The browser sends the boxes in the order of the page. The first genre chosen gives the
	// poster its colours, so the order travels apart.
	const order = textOf(form, 'order').split(',');
	const place = (key: string) => (order.includes(key) ? order.indexOf(key) : order.length);
	return {
		title: textOf(form, 'title'),
		description: textOf(form, 'description'),
		genres: all('genres').sort((a, b) => place(a) - place(b)),
		needs: all('needs'),
		level: textOf(form, 'level'),
		languages: all('languages'),
		equipment: all('equipment'),
		cost: textOf(form, 'cost'),
		when: textOf(form, 'when') === 'now' ? 'now' : 'date',
		day: textOf(form, 'day'),
		time: textOf(form, 'time'),
		end: textOf(form, 'end'),
		recurrence: textOf(form, 'recurrence'),
		area: textOf(form, 'area'),
		address: textOf(form, 'address'),
		point: textOf(form, 'point'),
		capacity: textOf(form, 'capacity'),
		unlimited: form.has('unlimited'),
		approval: form.has('approval'),
		visibility: textOf(form, 'visibility')
	};
}

export const toValues = (data: JamData, starts: string): JamValues => ({
	title: data.title,
	description: data.description,
	genres: data.genres,
	needs: data.needs,
	level: data.level,
	languages: data.languages,
	equipment: data.equipment,
	cost: data.cost,
	when: 'date',
	day: starts.slice(0, 10),
	time: starts.slice(11),
	end: data.endTime ?? '',
	recurrence: data.recurrence ?? '',
	area: data.area,
	address: data.address,
	point: writePoint(data),
	capacity: String(data.capacity ?? 5),
	unlimited: data.capacity === null,
	approval: data.approval,
	visibility: data.visibility
});

/** Text without control characters. Lines are kept only where they make sense. */
export function clean(text: string, length: number, lines = false): string {
	const plain = text.normalize('NFC').replace(/\r\n?/g, '\n');
	const allowed = lines ? /[^\P{Cc}\n]|\p{Bidi_Control}/gu : /\p{Cc}|\p{Bidi_Control}/gu;
	return [...plain.replace(allowed, ' ').trim()].slice(0, length).join('');
}

export const isDay = (text: string) =>
	/^\d{4}-\d{2}-\d{2}$/.test(text) &&
	!Number.isNaN(Date.parse(text)) &&
	new Date(text).toISOString().startsWith(text);
const isTime = (text: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(text);

/** Checks a day and its times. `current` is what it already was, which may have started. */
export function checkTimes(
	{ day, time, end }: Pick<JamValues, 'day' | 'time' | 'end'>,
	tz: string,
	current?: string,
	now = Date.now()
): JamProblems {
	const problems: JamProblems = {};
	if (end && !isTime(end)) problems.end = 'date';
	if (!isDay(day)) problems.day = 'date';
	else if (!isTime(time)) problems.time = 'date';
	else if (day > addDays(localNow(tz, now).slice(0, 10), 366)) problems.day = 'farAhead';
	else {
		const starts = `${day}T${time}`;
		if (starts !== current && timesOf(starts, isTime(end) ? end : null, tz).endsAt <= now)
			problems.day = 'past';
	}
	return problems;
}

/** Those that exist, once each and in the same order. */
export const known = <T extends string>(list: readonly T[], keys: string[]) =>
	[...new Set(keys)].map((key) => oneOf(list, key)).filter((key) => key !== undefined);

export interface FormContext {
	kind: 'user' | 'venue';
	city: Point & { tz: string };
	/** What it was and the date its form showed, when it is a change. */
	current?: { data: JamData; starts: string };
}

export function parseJam(
	values: JamValues,
	{ kind, city, current }: FormContext,
	now = Date.now()
): { data: JamData; problems?: never } | { problems: JamProblems; data?: never } {
	const problems: JamProblems = {};
	const title = clean(values.title, TITLE_LENGTH);
	const area = clean(values.area, AREA_LENGTH);
	const address = clean(values.address, ADDRESS_LENGTH);
	if (!title) problems.title = 'missing';
	if (!area) problems.area = 'missing';
	if (!address) problems.address = 'missing';

	const genres = known(GENRES, values.genres);
	if (!genres.length) problems.genres = 'genres';

	const improvised = kind === 'user' && !current && values.when === 'now';
	const local = localNow(city.tz, now);
	const endTime = isTime(values.end) ? values.end : null;
	let starts = improvised ? local : `${values.day}T${values.time}`;
	if (improvised) {
		if (!endTime) problems.end = 'needsEnd';
	} else Object.assign(problems, checkTimes(values, city.tz, current?.starts, now));
	const recurrence = improvised ? null : (oneOf(RECURRENCES, values.recurrence) ?? null);
	// The form shows the next date: if it was left alone, the series still counts from its first one.
	if (
		current?.data.recurrence &&
		recurrence === current.data.recurrence &&
		values.day === current.starts.slice(0, 10)
	)
		starts = current.data.starts.slice(0, 10) + starts.slice(10);

	let point = parsePoint(values.point);
	if (!point) problems.point = 'point';
	else if (kmBetween(point, city) > MAX_KM_FROM_CITY) problems.point = 'farAway';
	// The form rounds: a point left alone stays as exact as it was.
	if (point && current && values.point === writePoint(current.data))
		point = { lat: current.data.lat, lon: current.data.lon };

	let capacity: number | null = null;
	if (kind === 'user' && !values.unlimited) {
		capacity = Number(values.capacity);
		if (!Number.isInteger(capacity) || capacity < 2 || capacity > MAX_SEATS)
			problems.capacity = 'capacity';
	}
	if (!point || Object.keys(problems).length) return { problems };
	return {
		data: {
			title,
			description: clean(values.description, DESCRIPTION_LENGTH, true),
			area,
			address,
			lat: point.lat,
			lon: point.lon,
			approval: kind === 'user' && values.approval,
			visibility: kind === 'user' && values.visibility === 'list' ? 'list' : 'public',
			level: oneOf(LEVELS, values.level) ?? 'all',
			cost: oneOf(COSTS, values.cost) ?? 'free',
			capacity,
			starts,
			endTime,
			recurrence,
			genres,
			needs: known(INSTRUMENTS, values.needs),
			languages: known(SPOKEN, values.languages),
			equipment: known(EQUIPMENT, values.equipment)
		}
	};
}
