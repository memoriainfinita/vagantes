import { cityById } from '#lib/server/cities.ts';
import { sourceUrl } from '#lib/server/config.ts';
import { db } from '#lib/server/db.ts';
import { unreadRooms } from '#lib/server/rooms.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, cookies, params, route, url }) => ({
	// The address makes it run again when moving around, and the route says which chat is open.
	unread:
		locals.session && !locals.session.suspended
			? unreadRooms(
					db(),
					locals.session.user.id,
					url.pathname && route.id === '/chats/[id=id]' ? Number(params.id) : 0
				)
			: 0,
	lang: locals.lang,
	theme: locals.theme,
	lastCity: cityById(db(), Number(cookies.get('city')) || 0, locals.lang)?.slug ?? null,
	signedIn: locals.session !== null,
	sourceUrl: sourceUrl()
});
