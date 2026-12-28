import { fail, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { signedIn } from '#lib/server/access.ts';
import { cityById } from '#lib/server/cities.ts';
import { db } from '#lib/server/db.ts';
import { textOf } from '#lib/server/form.ts';
import { addTrip, readProfile, removeTrip, tripsOf, writeProfile } from '#lib/server/musicians.ts';
import { parseProfile, parseTrip, readProfileValues } from '#lib/server/profile-form.ts';
import type { ProfileValues, TripValues } from '#lib/profile-form.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => {
	const { user } = signedIn(event);
	const profile = readProfile(db(), user.id);
	const city = profile.cityId === null ? null : cityById(db(), profile.cityId, event.locals.lang);
	const initial: ProfileValues = {
		name: user.name,
		instruments: profile.instruments,
		genres: profile.genres,
		languages: profile.languages,
		level: profile.level ?? '',
		city: city?.name ?? '',
		bio: profile.bio,
		links: profile.links.join('\n')
	};
	return {
		id: user.id,
		initial,
		saved: event.url.searchParams.has('saved'),
		trips: tripsOf(db(), user.id, event.locals.lang)
	};
};

export const actions: Actions = {
	save: async (event) => {
		const { user } = signedIn(event);
		const { lang } = event.locals;
		const form = await event.request.formData();
		const values = readProfileValues(form);
		const { cityId } = readProfile(db(), user.id);
		const current = cityId === null ? null : (cityById(db(), cityId, lang) ?? null);
		const parsed = parseProfile(db(), values, { chosen: textOf(form, 'cityId'), current, lang });
		if (!parsed.profile)
			return fail(400, { values, problems: parsed.problems, cities: parsed.cities });
		writeProfile(db(), user.id, parsed.name, parsed.profile);
		redirect(303, resolve('/account/profile?saved'));
	},
	trip: async (event) => {
		const { user } = signedIn(event);
		const form = await event.request.formData();
		const trip: TripValues = {
			tripCity: textOf(form, 'tripCity').slice(0, 80),
			first: textOf(form, 'first'),
			last: textOf(form, 'last'),
			note: textOf(form, 'note')
		};
		const parsed = parseTrip(db(), trip, {
			chosen: textOf(form, 'tripCityId'),
			lang: event.locals.lang
		});
		if (!parsed.trip)
			return fail(400, { trip, tripProblems: parsed.problems, tripCities: parsed.cities });
		if (!addTrip(db(), user.id, parsed.trip)) return fail(409, { trip, tooMany: true });
		return { done: 'added' as const };
	},
	untrip: async (event) => {
		const { user } = signedIn(event);
		removeTrip(db(), user.id, Number(textOf(await event.request.formData(), 'id')) || 0);
		return { done: 'removed' as const };
	}
};
