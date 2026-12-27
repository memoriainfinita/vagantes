import { signedIn } from '#lib/server/access.ts';
import { db } from '#lib/server/db.ts';
import { exportData } from '#lib/server/leaving.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = (event) => {
	const { user } = signedIn(event);
	return new Response(JSON.stringify(exportData(db(), user), null, '\t'), {
		headers: {
			'content-type': 'application/json',
			'content-disposition': 'attachment; filename="vagantes.json"',
			'cache-control': 'no-store'
		}
	});
};
