import { redirect } from '@sveltejs/kit';
import { LANGS, THEMES, oneOf } from '#lib/keys.ts';
import type { RequestHandler } from './$types';

const YEAR = 365 * 86_400;

export const POST: RequestHandler = async ({ request, cookies, url }) => {
	const form = await request.formData();
	const lang = oneOf(LANGS, form.get('lang'));
	const theme = oneOf(THEMES, form.get('theme'));
	if (lang) cookies.set('lang', lang, { maxAge: YEAR });
	if (theme) cookies.set('theme', theme, { maxAge: YEAR });
	// Only paths of this site: resolving catches '//other.example' and similar.
	const wanted = form.get('back');
	const back = URL.parse(typeof wanted === 'string' ? wanted : '/', url);
	redirect(303, back?.origin === url.origin ? back.pathname + back.search : '/');
};
