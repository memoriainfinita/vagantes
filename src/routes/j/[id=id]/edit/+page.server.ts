import { fail, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { mapStyles } from '#lib/server/config.ts';
import { localNow } from '#lib/server/dates.ts';
import { db } from '#lib/server/db.ts';
import { readData, shownStart, writeData } from '#lib/server/editing.ts';
import { parseJam, readValues, toValues } from '#lib/server/jam-form.ts';
import { editableJam, isClosed } from '#lib/server/jam-page.ts';
import { correct } from '#lib/server/venues.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => {
	const { jam, city } = editableJam(event);
	if (isClosed(jam)) redirect(303, resolve('/j/[id=id]', { id: jam.id }));
	const local = localNow(city.tz, Date.now());
	const data = readData(db(), jam.id);
	return {
		id: jam.id,
		kind: jam.kind,
		taken: jam.taken,
		city,
		today: local.slice(0, 10),
		clock: local.slice(11),
		initial: toValues(data, shownStart(db(), jam.id, data)),
		styles: mapStyles()
	};
};

export const actions: Actions = {
	default: async (event) => {
		const { jam, user, city } = editableJam(event);
		if (isClosed(jam)) redirect(303, resolve('/j/[id=id]', { id: jam.id }));
		const values = readValues(await event.request.formData());
		const before = readData(db(), jam.id);
		const current = { data: before, starts: shownStart(db(), jam.id, before) };
		const { data, problems } = parseJam(values, { kind: jam.kind, city, current });
		if (!data) return fail(400, { values, problems });
		if (jam.kind === 'venue') {
			if (!correct(db(), jam.id, user, data)) return fail(409, { values, withdrawn: true });
		} else if (!writeData(db(), jam.id, data))
			return fail(409, { values, problems: { capacity: 'taken' as const } });
		redirect(303, resolve('/j/[id=id]', { id: jam.id }));
	}
};
