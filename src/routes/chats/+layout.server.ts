import { signedIn } from '#lib/server/access.ts';
import { cityById } from '#lib/server/cities.ts';
import { db } from '#lib/server/db.ts';
import { roomsOf } from '#lib/server/rooms.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = (event) => {
	const { user } = signedIn(event);
	const { params, locals, cookies, url } = event;
	// The one that is open is being read.
	const open = url.pathname.includes('/with/') ? undefined : params.id;
	return {
		now: Date.now(),
		tz: cityById(db(), Number(cookies.get('city')) || 0, locals.lang)?.tz ?? 'UTC',
		rooms: roomsOf(db(), user.id).map((room) => (room.id === open ? { ...room, unread: 0 } : room))
	};
};
