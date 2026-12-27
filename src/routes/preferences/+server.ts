import { redirect } from '@sveltejs/kit';
import { LANGS, THEMES, oneOf } from '#lib/keys.ts';
import { localPath } from '#lib/server/form.ts';
import type { RequestHandler } from './$types';

const YEAR = 365 * 86_400;

export const POST: RequestHandler = async ({ request, cookies, url }) => {
	const form = await request.formData();
	const lang = oneOf(LANGS, form.get('lang'));
	const theme = oneOf(THEMES, form.get('theme'));
	if (lang) cookies.set('lang', lang, { maxAge: YEAR });
	if (theme) cookies.set('theme', theme, { maxAge: YEAR });
	redirect(303, localPath(form.get('back'), url));
};
