import { self } from '$app/service-worker';
import type { Payload } from '../lib/notices.ts';

self.addEventListener('push', (event) => {
	if (!event.data) return;
	const { title, body, path, tag, lang } = event.data.json() as Payload;
	event.waitUntil(self.registration.showNotification(title, { body, tag, lang, data: { path } }));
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
