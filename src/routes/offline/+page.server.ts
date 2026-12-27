import { cityById } from '#lib/server/cities.ts';
import { localNow } from '#lib/server/dates.ts';
import { db } from '#lib/server/db.ts';
import { getJam } from '#lib/server/jams.ts';
import { myJams } from '#lib/server/mine.ts';
import type { PageServerLoad } from './$types';

/** What the service worker keeps, and shows by itself when there is no connection. */
export const load: PageServerLoad = ({ locals }) => {
	const now = Date.now();
	const { session, lang } = locals;
	if (!session || session.suspended) return { jams: [], at: null };
	const jams = myJams(db(), session.user.id, lang, now)
		.filter((jam) => jam.part === 'organizer' || jam.part === 'approved')
		.slice(0, 50)
		.flatMap(({ id, seriesDate }) => {
			const jam = getJam(db(), id, seriesDate, session.user.id, now);
			if (!jam || jam.cancelled || jam.ended || jam.removed) return [];
			return [{ ...jam, city: cityById(db(), jam.cityId, lang)! }];
		});
	return { jams, at: jams.length ? localNow(jams[0].city.tz, now) : null };
};
