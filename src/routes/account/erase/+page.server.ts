import { fail, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { dropSession, signedIn } from '#lib/server/access.ts';
import { parseEmail } from '#lib/server/accounts.ts';
import { noteErased } from '#lib/server/backup.ts';
import { db } from '#lib/server/db.ts';
import { textOf } from '#lib/server/form.ts';
import { eraseAccount } from '#lib/server/leaving.ts';
import { postLetter } from '#lib/server/notices.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => ({ email: signedIn(event).user.email });

export const actions: Actions = {
	default: async (event) => {
		const { user } = signedIn(event);
		if (parseEmail(textOf(await event.request.formData(), 'email')) !== user.email)
			return fail(400, { wrong: true });
		const copies = process.env.BACKUP_DIR;
		if (copies)
			await noteErased(copies, user.id).catch((error: unknown) =>
				console.error('It could not be noted for the backups:', error)
			);
		eraseAccount(db(), user);
		dropSession(event.cookies);
		postLetter(db(), { email: user.email, lang: event.locals.lang }, 'erased');
		redirect(303, resolve('/'));
	}
};
