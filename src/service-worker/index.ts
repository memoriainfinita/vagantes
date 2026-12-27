import { immutable } from '$app/manifest';
import { self } from '$app/service-worker';
import type { Payload } from '../lib/notices.ts';

const CACHE = 'offline';
/** The jams someone goes to, with their address. It is all that opens without a connection. */
const PAGE = '/offline';
const MINUTE = 60_000;

/** What that page needs. Everything else is left to the browser. */
const parts = new Set(
	immutable
		.filter(({ path }) => /\.(css|woff2)$/.test(path))
		.map(({ path }) => new URL(path, self.registration.scope).href)
);

let last = 0;
let turn = Promise.resolve();
/** One after another, so an old answer never takes the place of a newer one. */
const refresh = () =>
	(turn = turn.then(async () => {
		last = Date.now();
		try {
			const response = await fetch(PAGE, { cache: 'no-store' });
			if (response.ok) await (await caches.open(CACHE)).put(PAGE, response);
		} catch {
			// Without a connection the one from before stays.
		}
	}));

self.addEventListener('install', (event) => {
	event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([...parts])));
});
self.addEventListener('activate', (event) => {
	const start = async () => {
		await self.clients.claim();
		await refresh();
		const cache = await caches.open(CACHE);
		for (const { url } of await cache.keys())
			if (!parts.has(url) && new URL(url).pathname !== PAGE) await cache.delete(url);
	};
	event.waitUntil(start());
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;
	if (request.method === 'POST') {
		// It may have been a seat, or signing out: then nothing of theirs can stay here.
		const done = fetch(request);
		event.respondWith(done);
		if (!url.pathname.startsWith('/chats'))
			event.waitUntil(
				done.then(
					() => refresh(),
					() => {}
				)
			);
	} else if (request.mode === 'navigate') {
		const page = fetch(request);
		event.respondWith(page.catch(async () => (await caches.match(PAGE)) ?? Response.error()));
		event.waitUntil(
			page.then(
				() => (Date.now() - last > MINUTE ? refresh() : undefined),
				() => {}
			)
		);
	} else if (parts.has(url.href)) {
		event.respondWith(caches.match(request).then((kept) => kept ?? fetch(request)));
	} else if (url.pathname.endsWith('/__data.json') && Date.now() - last > MINUTE) {
		event.waitUntil(refresh());
	}
});

self.addEventListener('push', (event) => {
	if (!event.data) return;
	const { title, body, path, tag, lang } = event.data.json() as Payload;
	const options = { body, tag, lang, data: { path }, icon: '/icon-192.png', badge: '/badge.png' };
	// It may be about a jam that is kept.
	event.waitUntil(Promise.all([self.registration.showNotification(title, options), refresh()]));
});

self.addEventListener('notificationclick', (event) => {
	event.notification.close();
	const { path } = event.notification.data as { path: string };
	const open = async () => {
		// One that is already open goes there, instead of opening another.
		for (const page of await self.clients.matchAll({ type: 'window' })) {
			try {
				await (await page.focus()).navigate(path);
				return;
			} catch {
				// Not every browser lets it: the next one, or a new one.
			}
		}
		await self.clients.openWindow(path);
	};
	event.waitUntil(open());
});

// The browser changed its address by itself.
self.addEventListener('pushsubscriptionchange', (event) => {
	const change = event as ExtendableEvent & {
		oldSubscription?: PushSubscription | null;
		newSubscription?: PushSubscription | null;
	};
	const { oldSubscription, newSubscription } = change;
	const renew = async () => {
		const current =
			newSubscription ??
			(oldSubscription && (await self.registration.pushManager.subscribe(oldSubscription.options)));
		if (!current) return;
		await fetch('/account/notices/device', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(current)
		});
	};
	change.waitUntil(renew());
});
