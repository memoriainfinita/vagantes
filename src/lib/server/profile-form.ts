import { GENRES, INSTRUMENTS, LEVELS, SPOKEN, oneOf, type Lang } from '#lib/keys.ts';
import {
	BIO_LENGTH,
	MAX_LINKS,
	NOTE_LENGTH,
	type ProfileProblems,
	type ProfileValues,
	type TripProblems,
	type TripValues
} from '#lib/profile-form.ts';
import { parseName } from './accounts.ts';
import { resolveCity, type City } from './cities.ts';
import { addDays, localNow } from './dates.ts';
import type { Db } from './db.ts';
import { textOf } from './form.ts';
import { clean, isDay, known } from './jam-form.ts';
import type { Profile, Trip } from './musicians.ts';

/** Addresses of web pages, one per line. Null when one is not, or there are too many. */
export function parseLinks(text: string): string[] | null {
	const links = new Set<string>();
	for (const line of text.split('\n').map((l) => l.trim())) {
		if (!line) continue;
		const address = /^https?:\/\//i.test(line) ? line : `https://${line}`;
		if (address.length > 200 || /\s/.test(address) || !URL.canParse(address)) return null;
		const url = new URL(address);
		if (!url.hostname.includes('.') || url.username || url.password) return null;
		links.add(url.href);
	}
	return links.size <= MAX_LINKS ? [...links] : null;
}

export function readProfileValues(form: FormData): ProfileValues {
	const all = (name: string) => [
		...new Set(form.getAll(name).filter((v) => typeof v === 'string'))
	];
	return {
		name: textOf(form, 'name'),
		instruments: all('instruments'),
		genres: all('genres'),
		languages: all('languages'),
		level: textOf(form, 'level'),
		city: textOf(form, 'city').slice(0, 80),
		bio: textOf(form, 'bio'),
		links: textOf(form, 'links')
	};
}

/** `cities` are those that a name could mean, to choose one. */
export function parseProfile(
	db: Db,
	values: ProfileValues,
	{ chosen, current, lang }: { chosen: string; current: City | null; lang: Lang }
):
	| { name: string; profile: Profile; problems?: never }
	| { problems: ProfileProblems; cities: City[]; profile?: never } {
	const problems: ProfileProblems = {};
	const name = parseName(values.name);
	if (!name) problems.name = 'name';
	const links = parseLinks(values.links);
	if (!links) problems.links = 'links';
	let cityId: number | null = null;
	let cities: City[] = [];
	if (values.city.trim()) {
		const choice = resolveCity(db, values.city, chosen, lang, current);
		if ('city' in choice) cityId = choice.city.id;
		else {
			cities = choice.options;
			problems.city = cities.length ? 'which' : 'city';
		}
	}
	if (!name || !links || problems.city) return { problems, cities };
	return {
		name,
		profile: {
			cityId,
			links,
			level: oneOf(LEVELS, values.level) ?? null,
			bio: clean(values.bio, BIO_LENGTH, true),
			instruments: known(INSTRUMENTS, values.instruments),
			genres: known(GENRES, values.genres),
			languages: known(SPOKEN, values.languages)
		}
	};
}

export function parseTrip(
	db: Db,
	values: TripValues,
	{ chosen, lang }: { chosen: string; lang: Lang },
	now = Date.now()
):
	| { trip: Omit<Trip, 'id' | 'city'>; problems?: never }
	| { problems: TripProblems; cities: City[]; trip?: never } {
	const problems: TripProblems = {};
	const choice = resolveCity(db, values.tripCity, chosen, lang);
	const cities = 'options' in choice ? choice.options : [];
	if (!('city' in choice)) problems.tripCity = cities.length ? 'which' : 'city';
	const today = localNow('city' in choice ? choice.city.tz : 'UTC', now).slice(0, 10);
	if (!isDay(values.first)) problems.first = 'date';
	else if (values.first > addDays(today, 366)) problems.first = 'farAhead';
	if (!isDay(values.last)) problems.last = 'date';
	else if (values.last < today) problems.last = 'past';
	else if (values.last < values.first) problems.last = 'order';
	else if (values.last > addDays(today, 366)) problems.last = 'farAhead';
	if (!('city' in choice) || Object.keys(problems).length) return { problems, cities };
	return {
		trip: {
			cityId: choice.city.id,
			first: values.first,
			last: values.last,
			note: clean(values.note, NOTE_LENGTH)
		}
	};
}
