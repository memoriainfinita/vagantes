import { mapStyles, operator, operatorLangs, providers } from '#lib/server/config.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	operator: operator(),
	langs: operatorLangs(),
	...providers(),
	maps: [...new Set(Object.values(mapStyles()).map((url) => new URL(url).host))],
	copies: Boolean(process.env.BACKUP_DIR && process.env.BACKUP_KEY)
});
