import { error, redirect, type RequestEvent } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { signedIn } from './access.ts';
import type { User } from './accounts.ts';
import { cityById, type City } from './cities.ts';
import { db } from './db.ts';
import { getJam, mergedInto, type JamDetail } from './jams.ts';

type Event = Omit<RequestEvent, 'params'> & { params: { id: number } };

/** The jam of the address, as far as whoever asks may see it. */
export function jamOf({ params, url, locals }: Event, now = Date.now()): JamDetail {
	const date = url.searchParams.get('date') ?? undefined;
	const jam = getJam(db(), params.id, date, locals.session?.user.id ?? null, now);
	if (jam) return jam;
	const other = mergedInto(db(), params.id);
	if (other) redirect(303, resolve('/j/[id=id]', { id: other }));
	error(404, 'Not found');
}

/** The same, for whoever may change it: who organises it, or anyone with an account in a venue. */
export function editableJam(event: Event): { jam: JamDetail; user: User; city: City } {
	const { user } = signedIn(event);
	const jam = jamOf(event);
	if (jam.kind === 'user' && jam.role !== 'organizer') error(403, 'Forbidden');
	return { jam, user, city: cityById(db(), jam.cityId, event.locals.lang)! };
}

/** Nothing left to change: its only date has passed, or it was cancelled as a whole. */
export const isClosed = (jam: JamDetail) => jam.ended || (jam.past && !jam.recurrence);
