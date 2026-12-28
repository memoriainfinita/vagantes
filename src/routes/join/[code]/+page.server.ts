import { fail, redirect } from '@sveltejs/kit';
import { dev } from '$app/env';
import { resolve } from '$app/paths';
import { askToConfirm } from '#lib/server/access.ts';
import { parseEmail, parseName, readInvite, startSignup } from '#lib/server/accounts.ts';
import { db } from '#lib/server/db.ts';
import { textOf } from '#lib/server/form.ts';
import { operator } from '#lib/server/config.ts';
import type { Actions, PageServerLoad } from './$types';

/** Someone has to answer for the instance before anyone leaves their data in it. */
const open = () => dev || operator() !== null;

export const load: PageServerLoad = ({ params, locals }) => {
	const invite = readInvite(db(), params.code);
	return {
		valid: invite !== null,
		inviter: invite?.inviter ?? null,
		signedIn: !!locals.session,
		open: open()
	};
};

export const actions: Actions = {
	default: async (event) => {
		const form = await event.request.formData();
		const typed = {
			name: textOf(form, 'name'),
			email: textOf(form, 'email'),
			adult: form.has('adult')
		};
		const invite = readInvite(db(), event.params.code);
		if (!open()) return fail(503, { problem: 'closed' as const, ...typed });
		if (!invite) return fail(400, { problem: 'invite' as const, ...typed });
		const name = parseName(typed.name);
		if (!name) return fail(400, { problem: 'name' as const, ...typed });
		const email = parseEmail(typed.email);
		if (!email) return fail(400, { problem: 'email' as const, ...typed });
		if (!typed.adult) return fail(400, { problem: 'age' as const, ...typed });
		const problem = await askToConfirm(event, email, () =>
			startSignup(db(), { email, name, inviteId: invite.id })
		);
		if (problem) return fail(problem === 'tooMany' ? 429 : 502, { problem, ...typed });
		redirect(303, resolve('/code'));
	}
};
