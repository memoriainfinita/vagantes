import { fail } from '@sveltejs/kit';
import { welcome } from '#lib/server/access.ts';
import { confirmLink, linkEmail } from '#lib/server/accounts.ts';
import { db } from '#lib/server/db.ts';
import { deviceName } from '#lib/server/device.ts';
import type { Actions, PageServerLoad } from './$types';

// Opening the link does nothing by itself: mail filters open them too.
export const load: PageServerLoad = ({ params }) => ({ email: linkEmail(db(), params.token) });

export const actions: Actions = {
	default: (event) => {
		const confirmed = confirmLink(db(), event.params.token, {
			userId: event.locals.session?.user.id ?? null,
			device: deviceName(event.request.headers.get('user-agent'))
		});
		if (!confirmed) return fail(400);
		welcome(event, confirmed);
	}
};
