import { error } from '@sveltejs/kit';
import { createI18n } from '#lib/i18n/index.ts';
import { publicOrigin } from '#lib/server/access.ts';
import { db } from '#lib/server/db.ts';
import { parseSubscription, sendPush, subscribe, unsubscribe } from '#lib/server/push.ts';
import type { RequestHandler } from './$types';

/** Notices to this browser from now on. A first one proves that they arrive. */
export const POST: RequestHandler = async ({ locals, request, url }) => {
	if (!locals.session) error(401, 'Unauthorized');
	const subscription = parseSubscription(await request.json().catch(() => null));
	if (!subscription) error(400, 'Bad request');
	const { sessionId } = locals.session;
	const { lang } = locals;
	const body = createI18n(() => lang).m.notices.welcome;
	subscribe(db(), sessionId, subscription);
	const result = await sendPush(
		db(),
		subscription,
		{ title: 'Vagantes', body, path: '/account/notices', tag: 'welcome', lang },
		{ ttl: 60, urgent: true },
		publicOrigin(url)
	);
	if (result !== 'sent') {
		unsubscribe(db(), sessionId);
		error(502, 'Bad gateway');
	}
	return new Response(null, { status: 204 });
};

export const DELETE: RequestHandler = ({ locals }) => {
	if (!locals.session) error(401, 'Unauthorized');
	unsubscribe(db(), locals.session.sessionId);
	return new Response(null, { status: 204 });
};
