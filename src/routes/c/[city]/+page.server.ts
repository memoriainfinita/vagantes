import { error, fail } from '@sveltejs/kit';
import { signedIn } from '#lib/server/access.ts';
import { cityById, idFromSlug } from '#lib/server/cities.ts';
import { db } from '#lib/server/db.ts';
import { follow, follows, unfollow } from '#lib/server/follows.ts';
import { loadListing } from '#lib/server/listing.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => {
	const listing = loadListing(event);
	const user = event.locals.session?.user;
	return { ...listing, following: user ? follows(db(), user.id, listing.city.id) : false };
};

export const actions: Actions = {
	follow: (event) => {
		const { user } = signedIn(event);
		const city = cityById(db(), idFromSlug(event.params.city) || 0, event.locals.lang);
		if (!city) error(404, 'Not found');
		if (follows(db(), user.id, city.id)) {
			unfollow(db(), user.id, city.id);
			return { followed: false };
		}
		if (!follow(db(), user.id, city.id)) return fail(409, { tooMany: true });
		return { followed: true };
	}
};
