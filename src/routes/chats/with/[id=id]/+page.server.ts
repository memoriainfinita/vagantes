import { error, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { signedIn } from '#lib/server/access.ts';
import { sendTyped } from '#lib/server/chat-form.ts';
import { db } from '#lib/server/db.ts';
import { getMusician } from '#lib/server/musicians.ts';
import { refusalTo, roomWith } from '#lib/server/rooms.ts';
import type { Actions, PageServerLoad } from './$types';

/** The chat with someone, before there is one. */
export const load: PageServerLoad = (event) => {
	const { user } = signedIn(event);
	const other = getMusician(db(), event.params.id, event.locals.lang, user.id);
	if (!other || other.blocked || other.id === user.id) error(404, 'Not found');
	const room = roomWith(db(), user.id, other.id);
	if (room) redirect(303, resolve('/chats/[id=id]', { id: room }));
	return {
		other: { id: other.id, name: other.name },
		refusal: refusalTo(db(), user.id, other.id)
	};
};

export const actions: Actions = {
	default: async (event) => {
		const result = await sendTyped(event, { person: event.params.id });
		if (typeof result === 'number') redirect(303, resolve('/chats/[id=id]', { id: result }));
		return result;
	}
};
