import { searchCities } from '#lib/server/cities.ts';
import { db } from '#lib/server/db.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url, locals }) => {
	const query = (url.searchParams.get('q') ?? '').trim().slice(0, 80);
	return {
		query,
		asked: url.searchParams.has('q'),
		cities: searchCities(db(), query, locals.lang)
	};
};
