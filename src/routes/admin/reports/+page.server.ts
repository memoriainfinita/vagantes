import { asAdmin } from '#lib/server/access.ts';
import { db } from '#lib/server/db.ts';
import { allReports, mayDecide } from '#lib/server/reports.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => {
	const admin = asAdmin(event);
	return {
		now: Date.now(),
		reports: allReports(db()).map((r) => ({
			id: r.id,
			reason: r.reason,
			at: r.at,
			state: r.state,
			about: r.jam?.title ?? r.person?.name ?? null,
			group: mayDecide(r, admin.id)
				? ('yours' as const)
				: r.state === 'open' || r.state === 'appealed'
					? ('others' as const)
					: ('done' as const)
		}))
	};
};
