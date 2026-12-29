import { error, fail, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { signedIn } from '#lib/server/access.ts';
import { isNew } from '#lib/server/accounts.ts';
import { cityById } from '#lib/server/cities.ts';
import { localNow } from '#lib/server/dates.ts';
import { db } from '#lib/server/db.ts';
import { cancelAll, readData, readDate, writeDate } from '#lib/server/editing.ts';
import { textOf } from '#lib/server/form.ts';
import { addGuest, removeGuest, searchPeople } from '#lib/server/guests.ts';
import { editableJam, isClosed, jamOf } from '#lib/server/jam-page.ts';
import { invitesPerUser } from '#lib/server/limits.ts';
import { roomOfJam } from '#lib/server/rooms.ts';
import * as seats from '#lib/server/seats.ts';
import * as venues from '#lib/server/venues.ts';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

export const load: PageServerLoad = (event) => {
	const now = Date.now();
	const jam = jamOf(event, now);
	const city = cityById(db(), jam.cityId, event.locals.lang)!;
	const user = event.locals.session?.user;
	const who = (event.url.searchParams.get('who') ?? '').trim().slice(0, 40);
	const venue = user !== undefined && jam.kind === 'venue';
	return {
		jam,
		city,
		now,
		today: localNow(city.tz, now).slice(0, 10),
		signedIn: user !== undefined,
		closed: isClosed(jam),
		who,
		asked: event.url.searchParams.has('who'),
		room: (user && roomOfJam(db(), jam.id, user.id)) ?? null,
		found:
			user && jam.private && jam.role === 'organizer'
				? searchPeople(db(), who, user.id, jam.id)
				: [],
		history: venue ? venues.history(db(), jam.id) : [],
		similar:
			venue && (user.role === 'admin' || !isNew(user, now))
				? venues.similarTo(db(), readData(db(), jam.id), jam.id)
				: []
	};
};

/** The jam for whoever organises it. */
function organized(event: RequestEvent) {
	const { user } = signedIn(event);
	const jam = jamOf(event);
	if (jam.role !== 'organizer') error(403, 'Forbidden');
	return { jam, user };
}
/** A venue jam, for anyone with an account. */
function venue(event: RequestEvent) {
	const { user } = signedIn(event);
	const jam = jamOf(event);
	if (jam.kind !== 'venue') error(403, 'Forbidden');
	return { jam, user };
}
const numberIn = async (event: RequestEvent, name: string) =>
	Number(textOf(await event.request.formData(), name)) || 0;

function setCancelled(event: RequestEvent, cancelled: boolean) {
	const { jam, user } = editableJam(event);
	if (jam.past || jam.ended || jam.cancelled === cancelled) return;
	const { starts, ends } = readDate(db(), jam.occurrenceId);
	const data = { starts, ends, cancelled };
	if (jam.kind === 'venue') venues.correctDate(db(), jam.id, jam.occurrenceId, user, data);
	else writeDate(db(), jam.occurrenceId, data);
}

export const actions: Actions = {
	join: (event) => {
		const { user } = signedIn(event);
		const result = seats.join(db(), jamOf(event).occurrenceId, user.id);
		if (result === 'full' || result === 'closed') return fail(409, { said: result });
		return { said: result };
	},
	leave: (event) => {
		const { user } = signedIn(event);
		seats.leave(db(), jamOf(event).occurrenceId, user.id);
		return { said: 'left' as const };
	},
	share: async (event) => {
		const { jam, user } = organized(event);
		if (!invitesPerUser(String(user.id))) return fail(429, { said: 'tooManyInvites' as const });
		if (!addGuest(db(), jam.id, await numberIn(event, 'user'))) return fail(409);
		return { said: 'shared' as const };
	},
	unshare: async (event) => {
		const { jam } = organized(event);
		removeGuest(db(), jam.id, await numberIn(event, 'user'));
		return { said: 'unshared' as const };
	},
	/** Whoever was invited takes it out of their own list. */
	forget: (event) => {
		const { user } = signedIn(event);
		removeGuest(db(), jamOf(event).id, user.id);
		redirect(303, resolve('/jams'));
	},
	save: (event) => {
		const { user } = signedIn(event);
		const jam = jamOf(event);
		seats.setSaved(db(), jam.id, user.id, !jam.saved);
		return { said: jam.saved ? ('unsaved' as const) : ('saved' as const) };
	},
	approve: async (event) => {
		const { jam } = organized(event);
		const result = seats.approve(db(), jam.occurrenceId, await numberIn(event, 'user'));
		if (result === 'approved') return { said: 'accepted' as const };
		return fail(409, { said: result });
	},
	decline: async (event) => {
		const { jam } = organized(event);
		seats.decline(db(), jam.occurrenceId, await numberIn(event, 'user'));
		return { said: 'declined' as const };
	},
	cancel: (event) => {
		setCancelled(event, true);
		return { said: 'cancelled' as const };
	},
	restore: (event) => {
		setCancelled(event, false);
		return { said: 'restored' as const };
	},
	cancelAll: (event) => {
		cancelAll(db(), organized(event).jam.id);
		return { said: 'cancelled' as const };
	},
	confirm: (event) => {
		venues.confirm(db(), venue(event).jam.id);
		return { said: 'confirmed' as const };
	},
	doubt: (event) => {
		const { jam, user } = venue(event);
		venues.doubt(db(), jam.id, user);
		return { said: 'doubted' as const };
	},
	undo: async (event) => {
		const { jam, user } = venue(event);
		if (!venues.undo(db(), jam.id, await numberIn(event, 'revision'), user))
			return fail(409, { said: 'withdrawn' as const });
		return { said: 'undone' as const };
	},
	merge: async (event) => {
		const { jam, user } = venue(event);
		if (!venues.merge(db(), jam.id, await numberIn(event, 'jam'), user)) return fail(403);
		return { said: 'merged' as const };
	}
};
