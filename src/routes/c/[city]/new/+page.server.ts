import { error, fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { emptyValues } from '#lib/jam-form.ts';
import { signedIn } from '#lib/server/access.ts';
import { NEW_FOR, isNew } from '#lib/server/accounts.ts';
import { cityById, idFromSlug } from '#lib/server/cities.ts';
import { mapStyles } from '#lib/server/config.ts';
import { localNow } from '#lib/server/dates.ts';
import { db } from '#lib/server/db.ts';
import { parseJam, readValues } from '#lib/server/jam-form.ts';
import { NEW_JAMS, NEW_VENUE_JAMS, mayPublish, publish, similarTo } from '#lib/server/venues.ts';
import type { Actions, PageServerLoad } from './$types';

function context({
	params,
	url,
	locals
}: Pick<RequestEvent, 'url' | 'locals'> & { params: { city: string } }) {
	const id = idFromSlug(params.city);
	const city = Number.isNaN(id) ? undefined : cityById(db(), id, locals.lang);
	if (!city) error(404, 'Not found');
	return { city, kind: url.searchParams.get('kind') === 'venue' ? 'venue' : 'user' } as const;
}

export const load: PageServerLoad = (event) => {
	const { user } = signedIn(event);
	const { city, kind } = context(event);
	const local = localNow(city.tz, Date.now());
	return {
		city,
		kind,
		today: local.slice(0, 10),
		clock: local.slice(11),
		initial: emptyValues(local.slice(0, 10)),
		styles: mapStyles(),
		mayPublish: mayPublish(db(), user, kind),
		limits:
			isNew(user) && user.role !== 'admin'
				? { until: user.createdAt + NEW_FOR, jams: NEW_JAMS, venues: NEW_VENUE_JAMS }
				: null
	};
};

export const actions: Actions = {
	default: async (event) => {
		const { user } = signedIn(event);
		const { city, kind } = context(event);
		const form = await event.request.formData();
		const values = readValues(form);
		const { data, problems } = parseJam(values, { kind, city });
		if (!data) return fail(400, { values, problems });
		if (kind === 'venue' && !form.has('anyway')) {
			const similar = similarTo(db(), data);
			if (similar.length) return fail(409, { values, similar });
		}
		const id = publish(db(), user, { ...data, kind, cityId: city.id });
		if (id === 'limit') return fail(403, { values, limit: true });
		if (id === 'withdrawn') return fail(409, { values, withdrawn: true });
		redirect(303, resolve('/j/[id=id]', { id }));
	}
};
