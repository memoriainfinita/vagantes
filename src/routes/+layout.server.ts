import { cityById } from '#lib/server/cities.ts';
import { sourceUrl } from '#lib/server/config.ts';
import { db } from '#lib/server/db.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, cookies }) => ({
	lang: locals.lang,
	theme: locals.theme,
	lastCity: cityById(db(), Number(cookies.get('city')) || 0, locals.lang)?.slug ?? null,
	signedIn: locals.session !== null,
	sourceUrl: sourceUrl()
});
