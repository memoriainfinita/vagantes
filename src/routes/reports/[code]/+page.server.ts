import { error, fail } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { appealTyped, shownTo } from '#lib/server/report-page.ts';
import { reportByCode } from '#lib/server/reports.ts';
import type { Actions, PageServerLoad } from './$types';

/** To follow a report sent without an account. */
export const load: PageServerLoad = ({ params, url }) => {
	const report = reportByCode(db(), params.code);
	if (!report) error(404, 'Not found');
	return {
		now: Date.now(),
		sent: url.searchParams.has('sent'),
		email: report.email !== null,
		report: shownTo(report, 'reporter')
	};
};

export const actions: Actions = {
	appeal: async (event) => {
		const report = reportByCode(db(), event.params.code);
		const refused = await appealTyped(event, (id) => (id === report?.id ? 'reporter' : undefined));
		if (refused !== null) return fail(409, { refused });
	}
};
