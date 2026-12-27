import { error } from '@sveltejs/kit';
import { signedIn } from '#lib/server/access.ts';
import { cityById } from '#lib/server/cities.ts';
import { db } from '#lib/server/db.ts';
import { getMusician } from '#lib/server/musicians.ts';
import { block, unblock } from '#lib/server/blocks.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => {
	const { user } = signedIn(event);
	const { params, locals, cookies } = event;
	const musician = getMusician(db(), params.id, locals.lang, user.id);
	if (!musician) error(404, 'Not found');
	return {
		musician,
		own: musician.id === user.id,
		back: cityById(db(), Number(cookies.get('city')) || 0, locals.lang)?.slug ?? null
	};
};

export const actions: Actions = {
	block: (event) => {
		block(db(), signedIn(event).user.id, event.params.id);
	},
	unblock: (event) => {
		unblock(db(), signedIn(event).user.id, event.params.id);
	}
};
