import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import { building, dev } from '$app/env';
import { LANGS, THEMES, VIEWS, oneOf, type Lang } from '#lib/keys.ts';
import { BASE, dropSession, sessionToken, setSession } from '#lib/server/access.ts';
import { cleanAccounts, readSession, setLang } from '#lib/server/accounts.ts';
import { startBackups } from '#lib/server/backup.ts';
import { clearJournal, closeDb, db } from '#lib/server/db.ts';
import { startDelivery } from '#lib/server/delivery.ts';
import { extendRecurring } from '#lib/server/jams.ts';
import { hangUp } from '#lib/server/live.ts';
import { cleanLeft } from '#lib/server/leaving.ts';
import { cleanTrips } from '#lib/server/musicians.ts';
import { cleanReports } from '#lib/server/reports.ts';
import { cleanRooms } from '#lib/server/rooms.ts';
import { mapOrigins, operator } from '#lib/server/config.ts';

export function init() {
	if (building) return;
	const extend = () => {
		extendRecurring(db()).catch((error: unknown) => console.error(error));
	};
	extend();
	setInterval(extend, 6 * 3_600_000).unref();
	const clean = () => {
		cleanAccounts(db());
		cleanTrips(db());
		cleanLeft(db());
		cleanRooms(db());
		cleanReports(db());
		clearJournal(db());
	};
	clean();
	setInterval(clean, 3_600_000).unref();
	startBackups(db);
	// Notices are written without a request to take the address from.
	const origin = process.env.ORIGIN || (dev ? 'http://localhost:5173' : '');
	if (!origin)
		console.error('ORIGIN is needed to send notices. Until then they wait in the queue.');
	if (!dev && !operator())
		console.error(
			'OPERATOR_NAME and OPERATOR_EMAIL are needed. Until then nobody can create an account.'
		);
	const stop = origin ? startDelivery(db, new URL(origin).origin + BASE) : undefined;
	process.once('sveltekit:shutdown', () => {
		stop?.();
		closeDb();
	});
	if (!dev) for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, hangUp);
}

function preferred(header: string | null): Lang {
	const wanted = (header ?? '')
		.split(',')
		.map((part) => {
			const [tag, q] = part.trim().split(/;\s*q=/);
			return { lang: tag.slice(0, 2).toLowerCase(), q: q === undefined ? 1 : Number(q) };
		})
		.sort((a, b) => b.q - a.q);
	for (const { lang } of wanted) {
		const known = oneOf(LANGS, lang);
		if (known) return known;
	}
	return 'en';
}

export const handle: Handle = async ({ event, resolve }) => {
	const { cookies, locals, request } = event;
	locals.lang =
		oneOf(LANGS, cookies.get('lang')) ?? preferred(request.headers.get('accept-language'));
	locals.theme = oneOf(THEMES, cookies.get('theme')) ?? 'system';
	locals.view = oneOf(VIEWS, cookies.get('view')) ?? 'posters';

	const token = sessionToken(cookies);
	const current = token ? readSession(db(), token) : null;
	locals.session = current;
	if (current && current.lang !== locals.lang) setLang(db(), current.user.id, locals.lang);
	if (token && !current) dropSession(cookies);
	else if (token && current?.renewed) setSession(cookies, token);

	const response = await resolve(event, {
		transformPageChunk: ({ html }) =>
			html.replace('%lang%', locals.lang).replace('%theme%', locals.theme)
	});
	const policy = response.headers.get('content-security-policy');
	if (policy) {
		const origins = mapOrigins().join(' ');
		response.headers.set(
			'content-security-policy',
			policy.replace(/(connect-src|img-src) /g, `$1 ${origins} `)
		);
	}
	response.headers.set('x-content-type-options', 'nosniff');
	if (process.env.ORIGIN?.startsWith('https:'))
		response.headers.set('strict-transport-security', 'max-age=31536000');
	// Links to sign in and invitations carry their secret in the address.
	response.headers.set('referrer-policy', 'same-origin');
	response.headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=(self)');
	if (response.headers.get('content-type')?.startsWith('text/html')) {
		response.headers.append('vary', 'accept-language, cookie');
		response.headers.set('cache-control', 'private, no-cache');
	}
	return response;
};

export const handleError: HandleServerError = ({ kind, error }) => {
	// Without the address, which can hold what someone searched for.
	if (kind === 'unknown') console.error(error);
};
