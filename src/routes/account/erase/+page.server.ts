import { fail, redirect } from '@sveltejs/kit';
import { dropSession, signedIn } from '#lib/server/access.ts';
import { parseEmail } from '#lib/server/accounts.ts';
import { db } from '#lib/server/db.ts';
import { textOf } from '#lib/server/form.ts';
import { eraseAccount } from '#lib/server/leaving.ts';
import { letters } from '#lib/server/letters.ts';
import { sendMail } from '#lib/server/mail.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => ({ email: signedIn(event).user.email });

export const actions: Actions = {
	default: async (event) => {
		const { user } = signedIn(event);
		if (parseEmail(textOf(await event.request.formData(), 'email')) !== user.email)
			return fail(400, { wrong: true });
		eraseAccount(db(), user);
		dropSession(event.cookies);
		// It is already done: that the email does not leave changes nothing.
		sendMail(user.email, letters[event.locals.lang].erased()).catch((error: unknown) =>
			console.error('Email could not be sent:', error)
		);
		redirect(303, '/');
	}
};
