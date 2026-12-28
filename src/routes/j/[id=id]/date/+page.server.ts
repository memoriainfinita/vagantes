import { error, fail, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { endOf, localNow } from '#lib/server/dates.ts';
import { db } from '#lib/server/db.ts';
import { writeDate } from '#lib/server/editing.ts';
import { textOf } from '#lib/server/form.ts';
import { checkTimes } from '#lib/server/jam-form.ts';
import { editableJam } from '#lib/server/jam-page.ts';
import { correctDate } from '#lib/server/venues.ts';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

function dateOf(event: RequestEvent) {
	const found = editableJam(event);
	if (!found.jam.recurrence || found.jam.past || found.jam.ended) error(404, 'Not found');
	return found;
}

export const load: PageServerLoad = (event) => {
	const { jam, city } = dateOf(event);
	return {
		id: jam.id,
		title: jam.title,
		seriesDate: jam.seriesDate,
		city,
		today: localNow(city.tz, Date.now()).slice(0, 10),
		values: {
			day: jam.starts.slice(0, 10),
			time: jam.starts.slice(11),
			end: jam.ends?.slice(11) ?? ''
		}
	};
};

export const actions: Actions = {
	default: async (event) => {
		const { jam, user, city } = dateOf(event);
		const form = await event.request.formData();
		const values = {
			day: textOf(form, 'day'),
			time: textOf(form, 'time'),
			end: textOf(form, 'end')
		};
		const problems = checkTimes(values, city.tz, jam.starts);
		if (Object.keys(problems).length) return fail(400, { values, problems });
		const starts = `${values.day}T${values.time}`;
		const data = {
			starts,
			ends: values.end ? endOf(starts, values.end) : null,
			cancelled: jam.cancelled
		};
		if (jam.kind === 'venue') correctDate(db(), jam.id, jam.occurrenceId, user, data);
		else writeDate(db(), jam.occurrenceId, data);
		redirect(303, `${resolve('/j/[id=id]', { id: jam.id })}?date=${jam.seriesDate}`);
	}
};
