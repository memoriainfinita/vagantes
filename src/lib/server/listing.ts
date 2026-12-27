import { error, type RequestEvent } from '@sveltejs/kit';
import { cellOf, kmBetween } from '#lib/grid.ts';
import { GENRES, INSTRUMENTS, LEVELS, RADII, VIEWS, WHENS, oneOf } from '#lib/keys.ts';
import { cityById, idFromSlug } from './cities.ts';
import { db } from './db.ts';
import { listJams, type Filters } from './jams.ts';

const YEAR = 365 * 86_400;
const MAX_KM_FROM_CITY = 50;

function near(cookie: string | undefined) {
	const [lat, lon] = (cookie ?? '').split(',').map(Number);
	if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return undefined;
	return cellOf(lat, lon);
}

/** What the listing and the map share: city, filters and jams. */
export function loadListing({
	params,
	url,
	cookies,
	locals
}: Pick<RequestEvent, 'url' | 'cookies' | 'locals'> & { params: { city: string } }) {
	const id = idFromSlug(params.city);
	const city = Number.isNaN(id) ? undefined : cityById(db(), id, locals.lang);
	if (!city) error(404, 'Not found');
	cookies.set('city', String(city.id), { maxAge: YEAR });

	const q = url.searchParams;
	const view = oneOf(VIEWS, q.get('view'));
	if (view) cookies.set('view', view, { maxAge: YEAR });
	const filters: Filters = {
		when: oneOf(WHENS, q.get('when')) ?? 'week',
		km: RADII.find((km) => String(km) === q.get('km')) ?? 25,
		genre: oneOf(GENRES, q.get('genre')),
		need: oneOf(INSTRUMENTS, q.get('need')),
		level: oneOf(LEVELS, q.get('level')),
		order: q.get('order') === 'near' ? 'near' : 'date',
		page: Math.min(1000, Math.max(1, Math.floor(Number(q.get('page'))) || 1))
	};
	const own = near(cookies.get('near'));
	const measured = own !== undefined && kmBetween(city, own) <= MAX_KM_FROM_CITY;
	return {
		city,
		filters,
		view: view ?? locals.view,
		/** Distances are from the person's cell and not from the centre of the city. */
		measured,
		...listJams(db(), city, measured ? own : city, filters, Date.now(), locals.session?.user.id)
	};
}
