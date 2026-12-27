import { error, fail, redirect } from '@sveltejs/kit';
import { oneOf } from '#lib/keys.ts';
import { ACTIONS, REPORT_LENGTH } from '#lib/reports.ts';
import { asAdmin, publicOrigin } from '#lib/server/access.ts';
import { db } from '#lib/server/db.ts';
import { readData } from '#lib/server/editing.ts';
import { textOf } from '#lib/server/form.ts';
import { clean } from '#lib/server/jam-form.ts';
import { notify } from '#lib/server/notify.ts';
import {
	actionsFor,
	attachedTo,
	decide,
	mayDecide,
	reportById,
	told
} from '#lib/server/reports.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => {
	const admin = asAdmin(event);
	const report = reportById(db(), event.params.id);
	if (!report) error(404, 'Not found');
	const jam = report.jam && readData(db(), report.jam.id);
	return {
		now: Date.now(),
		report,
		messages: attachedTo(db(), report.id),
		jam: jam && { description: jam.description, address: jam.address, area: jam.area },
		mayDecide: mayDecide(report, admin.id),
		actions: actionsFor(report)
	};
};

export const actions: Actions = {
	default: async (event) => {
		const admin = asAdmin(event);
		const form = await event.request.formData();
		const typed = { action: textOf(form, 'action'), explanation: textOf(form, 'explanation') };
		const action = oneOf(ACTIONS, typed.action);
		const explanation = clean(typed.explanation, REPORT_LENGTH, true);
		if (!action || !explanation) return fail(400, { typed, late: false });
		const { id } = event.params;
		if (!decide(db(), id, admin.id, action, explanation)) return fail(409, { typed, late: true });
		const origin = publicOrigin(event.url);
		for (const person of told(db(), id))
			notify(person, (l) =>
				l.decided({
					reported: person.reported,
					link: `${origin}/reports${person.code ? `/${person.code}` : ''}`
				})
			);
		redirect(303, '/admin/reports');
	}
};
