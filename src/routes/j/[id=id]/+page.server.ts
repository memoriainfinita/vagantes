import { error } from '@sveltejs/kit';
import { cityById } from '#lib/server/cities.ts';
import { localNow } from '#lib/server/dates.ts';
import { db } from '#lib/server/db.ts';
import { getJam } from '#lib/server/jams.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params, url, locals }) => {
	const now = Date.now();
	const jam = getJam(db(), params.id, url.searchParams.get('date') ?? undefined, now);
	if (!jam) error(404, 'Not found');
	const city = cityById(db(), jam.cityId, locals.lang)!;
	return { jam, city, now, today: localNow(city.tz, now).slice(0, 10) };
};
