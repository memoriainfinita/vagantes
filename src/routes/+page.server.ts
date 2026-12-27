import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent }) => {
	const { lastCity } = await parent();
	redirect(307, lastCity ? resolve('/c/[city]', { city: lastCity }) : resolve('/cities'));
};
