import { fail } from '@sveltejs/kit';
import { signedIn } from '#lib/server/access.ts';
import { db } from '#lib/server/db.ts';
import { appealTyped, shownTo } from '#lib/server/report-page.ts';
import { reportsAbout, reportsBy } from '#lib/server/reports.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => {
	const { user } = signedIn(event);
	return {
		now: Date.now(),
		sent: event.url.searchParams.has('sent'),
		suspended: event.locals.session!.suspended,
		about: reportsAbout(db(), user.id).map((r) => shownTo(r, 'reported')),
		by: reportsBy(db(), user.id).map((r) => shownTo(r, 'reporter'))
	};
};

export const actions: Actions = {
	appeal: async (event) => {
		const { user } = signedIn(event);
		const refused = await appealTyped(event, (id) =>
			reportsAbout(db(), user.id).some((r) => r.id === id)
				? 'reported'
				: reportsBy(db(), user.id).some((r) => r.id === id)
					? 'reporter'
					: undefined
		);
		if (refused !== null) return fail(409, { refused });
	}
};
