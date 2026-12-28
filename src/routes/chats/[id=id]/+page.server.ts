import { error, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { signedIn } from '#lib/server/access.ts';
import { sendTyped } from '#lib/server/chat-form.ts';
import { db } from '#lib/server/db.ts';
import { leaveRoom, markRead, readRoom, setMuted } from '#lib/server/rooms.ts';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

export const load: PageServerLoad = (event) => {
	const { user } = signedIn(event);
	const before = Number(event.url.searchParams.get('before')) || undefined;
	const room = readRoom(db(), event.params.id, user.id, { before });
	if (!room) error(404, 'Not found');
	if (!before) markRead(db(), room.id, user.id);
	return { room };
};

function roomOf(event: RequestEvent) {
	const { user } = signedIn(event);
	const room = readRoom(db(), event.params.id, user.id);
	if (!room) error(404, 'Not found');
	return { user, room };
}

export const actions: Actions = {
	send: async (event) => {
		const result = await sendTyped(event, { room: event.params.id });
		if (typeof result !== 'number') return result;
	},
	mute: (event) => {
		const { user, room } = roomOf(event);
		setMuted(db(), room.id, user.id, !room.muted);
	},
	leave: (event) => {
		const { user, room } = roomOf(event);
		if (room.jamId === null) error(400, 'Bad request');
		leaveRoom(db(), room.jamId, user.id);
		redirect(303, resolve('/chats'));
	}
};
