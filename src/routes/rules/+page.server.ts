import { NEW_FOR } from '#lib/server/accounts.ts';
import { NEW_JAMS, NEW_VENUE_JAMS } from '#lib/server/venues.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	limits: { days: NEW_FOR / 86_400_000, jams: NEW_JAMS, venues: NEW_VENUE_JAMS }
});
