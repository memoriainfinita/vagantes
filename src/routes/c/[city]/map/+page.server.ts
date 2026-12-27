import { loadListing } from '#lib/server/listing.ts';
import { mapStyles } from '#lib/server/config.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => ({ ...loadListing(event), styles: mapStyles() });
