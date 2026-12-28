import { db } from '#lib/server/db.ts';
import type { RequestHandler } from './$types';

/** For whatever watches the instance: it answers only if the database does. */
export const GET: RequestHandler = () => {
	db().prepare('SELECT 1 FROM user LIMIT 1').get();
	return new Response('ok', { headers: { 'cache-control': 'no-store' } });
};
