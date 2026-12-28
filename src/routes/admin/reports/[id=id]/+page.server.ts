import { error, fail, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { oneOf } from '#lib/keys.ts';
import { ACTIONS, needsRule, REPORT_LENGTH, RULES } from '#lib/reports.ts';
import { asAdmin, publicOrigin } from '#lib/server/access.ts';
import { db } from '#lib/server/db.ts';
import { readData } from '#lib/server/editing.ts';
import { textOf } from '#lib/server/form.ts';
import { clean } from '#lib/server/jam-form.ts';
import { postLetter } from '#lib/server/notices.ts';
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
		const typed = {
			action: textOf(form, 'action'),
			rule: textOf(form, 'rule'),
			explanation: textOf(form, 'explanation')
		};
		const action = oneOf(ACTIONS, typed.action);
		const explanation = clean(typed.explanation, REPORT_LENGTH, true);
		const rule = oneOf(RULES, typed.rule) ?? null;
		if (!action || !explanation || (needsRule(action) && !rule))
			return fail(400, { typed, late: false });
		const { id } = event.params;
		if (!decide(db(), id, admin.id, action, explanation, rule))
			return fail(409, { typed, late: true });
		const origin = publicOrigin(event.url);
		for (const person of told(db(), id))
			postLetter(db(), person, 'decided', {
				reported: person.reported,
				link: `${origin}/reports${person.code ? `/${person.code}` : ''}`
			});
		redirect(303, resolve('/admin/reports'));
	}
};
