import { fail, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { GENRES } from '#lib/keys.ts';
import { signedIn } from '#lib/server/access.ts';
import { resolveCity } from '#lib/server/cities.ts';
import { db } from '#lib/server/db.ts';
import {
	follow,
	followed,
	followedGenres,
	setFollowedGenres,
	unfollow
} from '#lib/server/follows.ts';
import { textOf } from '#lib/server/form.ts';
import { known } from '#lib/server/jam-form.ts';
import { setWants, wants } from '#lib/server/notices.ts';
import { isSubscribed, pushKeys } from '#lib/server/push.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => {
	const { user, sessionId } = signedIn(event);
	return {
		email: user.email,
		wants: wants(db(), user.id),
		cities: followed(db(), user.id, event.locals.lang),
		genres: followedGenres(db(), user.id),
		key: pushKeys(db()).publicKey,
		here: isSubscribed(db(), sessionId),
		saved: event.url.searchParams.has('saved')
	};
};

const strings = (form: FormData, name: string) => [
	...new Set(form.getAll(name).filter((v) => typeof v === 'string'))
];

export const actions: Actions = {
	save: async (event) => {
		const { user } = signedIn(event);
		const form = await event.request.formData();
		setWants(db(), user.id, new Set(strings(form, 'kinds')));
		setFollowedGenres(db(), user.id, known(GENRES, strings(form, 'genres')));
		redirect(303, resolve('/account/notices?saved'));
	},
	follow: async (event) => {
		const { user } = signedIn(event);
		const form = await event.request.formData();
		const typed = textOf(form, 'city').slice(0, 80);
		const choice = resolveCity(db(), typed, textOf(form, 'cityId'), event.locals.lang);
		if ('options' in choice) {
			const problem = choice.options.length ? ('which' as const) : ('city' as const);
			return fail(400, { typed, cities: choice.options, problem });
		}
		if (!follow(db(), user.id, choice.city.id))
			return fail(409, { typed, cities: [], problem: 'tooMany' as const });
		return { done: 'followed' as const };
	},
	unfollow: async (event) => {
		const { user } = signedIn(event);
		unfollow(db(), user.id, Number(textOf(await event.request.formData(), 'id')) || 0);
		return { done: 'unfollowed' as const };
	}
};
