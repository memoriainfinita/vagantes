import { error } from '@sveltejs/kit';
import { GENRES, INSTRUMENTS, LEVELS, RADII, oneOf } from '#lib/keys.ts';
import { signedIn } from '#lib/server/access.ts';
import { cityById, idFromSlug } from '#lib/server/cities.ts';
import { db } from '#lib/server/db.ts';
import { listMusicians, readProfile, type PeopleFilters } from '#lib/server/musicians.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => {
	const { user } = signedIn(event);
	const { params, url, locals } = event;
	const id = idFromSlug(params.city);
	const city = Number.isNaN(id) ? undefined : cityById(db(), id, locals.lang);
	if (!city) error(404, 'Not found');
	const q = url.searchParams;
	const filters: PeopleFilters = {
		km: RADII.find((km) => String(km) === q.get('km')) ?? 25,
		instrument: oneOf(INSTRUMENTS, q.get('instrument')),
		genre: oneOf(GENRES, q.get('genre')),
		level: oneOf(LEVELS, q.get('level')),
		passing: q.get('show') === 'passing',
		page: Math.min(1000, Math.max(1, Math.floor(Number(q.get('page'))) || 1))
	};
	return {
		city,
		filters,
		listed: readProfile(db(), user.id).instruments.length > 0,
		...listMusicians(db(), city, filters, locals.lang, user.id)
	};
};
