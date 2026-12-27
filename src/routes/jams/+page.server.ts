import { signedIn } from '#lib/server/access.ts';
import { db } from '#lib/server/db.ts';
import { myJams } from '#lib/server/mine.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => {
	const { user } = signedIn(event);
	return { jams: myJams(db(), user.id, event.locals.lang) };
};
