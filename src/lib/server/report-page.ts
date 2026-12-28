import type { RequestEvent } from '@sveltejs/kit';
import { REPORT_LENGTH } from '#lib/reports.ts';
import { publicOrigin } from './access.ts';
import { db } from './db.ts';
import { textOf } from './form.ts';
import { clean } from './jam-form.ts';
import { postLetter } from './notices.ts';
import { admins, appeal, type Report } from './reports.ts';

/** What each side is told. Whoever was reported never learns by whom, nor what they wrote. */
export const shownTo = (report: Report, by: 'reporter' | 'reported') => ({
	id: report.id,
	reason: report.reason,
	at: report.at,
	state: report.state,
	jam: report.jam,
	about: report.jam?.title ?? report.person?.name ?? null,
	text: by === 'reporter' ? report.text : null,
	appeal:
		report.appeal?.by === by ? report.appeal : report.appeal && { ...report.appeal, text: '' },
	decisions: report.decisions.map(({ action, rule, explanation, at }) => ({
		action,
		rule,
		explanation,
		at
	}))
});

/**
 * `find` says on which side someone is of the report they name. Returns the report if it could not
 * be appealed.
 */
export async function appealTyped(
	event: RequestEvent,
	find: (id: number) => 'reporter' | 'reported' | undefined
) {
	const form = await event.request.formData();
	const id = Number(textOf(form, 'id')) || 0;
	const text = clean(textOf(form, 'text'), REPORT_LENGTH, true);
	const by = find(id);
	if (!by || !text || !appeal(db(), id, by, text)) return id;
	const origin = publicOrigin(event.url);
	for (const admin of admins(db()))
		postLetter(db(), admin, 'reportWaiting', `${origin}/admin/reports/${id}`);
	return null;
}
