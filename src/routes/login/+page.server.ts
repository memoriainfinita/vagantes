import { fail, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { askToConfirm } from '#lib/server/access.ts';
import { parseEmail, startLogin } from '#lib/server/accounts.ts';
import { db } from '#lib/server/db.ts';
import { localPath, textOf } from '#lib/server/form.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	const back = localPath(url.searchParams.get('back'), url);
	if (locals.session) redirect(303, back);
	return { back };
};

export const actions: Actions = {
	default: async (event) => {
		const form = await event.request.formData();
		const typed = textOf(form, 'email');
		const email = parseEmail(typed);
		if (!email) return fail(400, { problem: 'email' as const, email: typed });
		const back = localPath(form.get('back'), event.url);
		const problem = await askToConfirm(event, email, () => startLogin(db(), email, back));
		if (problem) return fail(problem === 'tooMany' ? 429 : 502, { problem, email: typed });
		redirect(303, resolve('/code'));
	}
};
