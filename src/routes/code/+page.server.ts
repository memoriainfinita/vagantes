import { fail, redirect } from '@sveltejs/kit';
import { askToConfirm, pendingToken, welcome } from '#lib/server/access.ts';
import { confirmCode, pendingEmail, reissue } from '#lib/server/accounts.ts';
import { db } from '#lib/server/db.ts';
import { textOf } from '#lib/server/form.ts';
import { deviceName } from '#lib/server/device.ts';
import { letters } from '#lib/server/letters.ts';
import { codesPerNetwork, network } from '#lib/server/limits.ts';
import { sendMail } from '#lib/server/mail.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ cookies, locals }) => {
	const email = pendingEmail(db(), pendingToken(cookies));
	if (!email) redirect(303, locals.session ? '/account' : '/login');
	return { email };
};

export const actions: Actions = {
	confirm: async (event) => {
		const { cookies, locals, request } = event;
		const code = textOf(await request.formData(), 'code').replace(/\D/g, '');
		if (!codesPerNetwork(network(event.getClientAddress())))
			return fail(429, { problem: 'tooMany' as const });
		const confirmed = confirmCode(db(), pendingToken(cookies), code, {
			userId: locals.session?.user.id ?? null,
			device: deviceName(request.headers.get('user-agent'))
		});
		if (!confirmed) return fail(400, { problem: 'code' as const });
		if (confirmed.replaced)
			sendMail(confirmed.replaced, letters[locals.lang].replaced()).catch((error: unknown) =>
				console.error('Email could not be sent:', error)
			);
		welcome(event, confirmed);
	},
	again: async (event) => {
		const pending = pendingToken(event.cookies);
		const email = pendingEmail(db(), pending);
		if (!email) redirect(303, '/login');
		const problem = await askToConfirm(event, email, () => reissue(db(), pending));
		if (problem) return fail(problem === 'tooMany' ? 429 : 502, { problem });
		return { sent: true };
	}
};
