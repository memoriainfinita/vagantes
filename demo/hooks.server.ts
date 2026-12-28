import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { handle as handleApp, init as initApp } from '../src/hooks.server.ts';
import { resolve } from '$app/paths';
import { setSession } from '#lib/server/access.ts';
import { confirmCode, createInvite, startLogin } from '#lib/server/accounts.ts';
import { closeDb, db } from '#lib/server/db.ts';
import { bar } from './bar.ts';
import { prepare } from './people.ts';
import { use } from './state.ts';

export { handleError } from '../src/hooks.server.ts';

export function init() {
	prepare(db());
	initApp();
}

/** Looks at the app as someone else, or as a visitor. */
const change: Handle = async ({ event }) => {
	const who = (await event.request.formData()).get('who');
	event.cookies.delete('session');
	if (who === 'new') {
		const code = createInvite(db(), {})!;
		redirect(303, resolve('/join/[code]', { code }));
	}
	const email = db()
		.prepare<[number], string>('SELECT email FROM user WHERE id = ?')
		.pluck()
		.get(Number(who) || 0);
	if (email) {
		const { browser, code } = startLogin(db(), email, '/');
		const { session } = confirmCode(db(), browser, code, { userId: null, device: 'Demo' })!;
		setSession(event.cookies, session!);
		// The app waits a little before writing to someone. Whoever looks as them wants to see it.
		db().prepare('UPDATE notice SET due_at = 0 WHERE user_id = ?').run(Number(who));
	}
	const referrer = URL.parse(event.request.referrer);
	redirect(
		303,
		referrer?.pathname.startsWith(resolve('/') + 'c/') ? referrer.pathname : resolve('/')
	);
};

/** Forgets everything and prepares it again, dated from today. */
const again = () => {
	closeDb();
	use(undefined);
	prepare(db());
	redirect(303, resolve('/'));
};

export const handle: Handle = async ({ event, resolve: respond }) => {
	const path = event.url.pathname;
	if (event.request.method === 'POST') {
		if (path === resolve('/') + 'demo/be') return change({ event, resolve: respond });
		if (path === resolve('/') + 'demo/again') return again();
	}
	return handleApp({
		event,
		resolve: async (event, options) =>
			path === resolve('/') + 'demo/bar'
				? new Response(bar(event), { headers: { 'content-type': 'text/html' } })
				: respond(event, {
						...options,
						transformPageChunk: async (chunk) =>
							((await options?.transformPageChunk?.(chunk)) ?? chunk.html).replace(
								/<body[^>]*>/,
								(body) => body + bar(event)
							)
					})
	});
};
