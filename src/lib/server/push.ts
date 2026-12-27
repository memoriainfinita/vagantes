import { generateRequestDetails, generateVAPIDKeys } from 'web-push';
import type { Payload } from '#lib/notices.ts';
import type { Db } from './db.ts';

/** Where the browsers receive. The app asks no other address: they come from whoever signs in. */
const SERVICES = [
	'fcm.googleapis.com',
	'updates.push.services.mozilla.com',
	'.push.apple.com',
	'.notify.windows.com'
];

export interface Subscription {
	endpoint: string;
	keys: { p256dh: string; auth: string };
}

const bytes = (value: unknown) =>
	typeof value === 'string' && /^[\w-]{1,100}={0,2}$/.test(value)
		? Buffer.from(value, 'base64url').length
		: 0;

/** What a browser says of itself, or null when it is not a subscription to a known service. */
export function parseSubscription(value: unknown): Subscription | null {
	const { endpoint, keys } = (value ?? {}) as Partial<Subscription>;
	if (typeof endpoint !== 'string' || endpoint.length > 1000 || !URL.canParse(endpoint))
		return null;
	const url = new URL(endpoint);
	const own = (process.env.PUSH_ORIGINS ?? '').split(/\s+/).includes(url.origin);
	const known = SERVICES.some((s) =>
		s.startsWith('.') ? url.hostname.endsWith(s) : url.hostname === s
	);
	if (!own && !(known && url.protocol === 'https:' && !url.port && !url.username)) return null;
	if (bytes(keys?.p256dh) !== 65 || bytes(keys?.auth) !== 16) return null;
	return { endpoint, keys: { p256dh: keys!.p256dh, auth: keys!.auth } };
}

interface Keys {
	publicKey: string;
	privateKey: string;
}
/** The keys that identify this instance before the services. Made once: with others, nobody would receive. */
export const pushKeys = (db: Db): Keys =>
	db
		.transaction(() => {
			const stored = db
				.prepare<[], string>(`SELECT value FROM setting WHERE key = 'push'`)
				.pluck()
				.get();
			if (stored) return JSON.parse(stored) as Keys;
			const keys = generateVAPIDKeys();
			db.prepare(`INSERT INTO setting VALUES ('push', ?)`).run(JSON.stringify(keys));
			return keys;
		})
		.immediate();

/** One per session, so closing it, here or from another device, ends its notices too. */
export const subscribe = (
	db: Db,
	sessionId: number,
	{ endpoint, keys }: Subscription,
	now = Date.now()
) =>
	db
		.transaction(() => {
			db.prepare('DELETE FROM push WHERE endpoint = ? OR session_id = ?').run(endpoint, sessionId);
			db.prepare('INSERT INTO push VALUES (?, ?, ?, ?, ?)').run(
				sessionId,
				endpoint,
				keys.p256dh,
				keys.auth,
				now
			);
		})
		.immediate();
export const unsubscribe = (db: Db, sessionId: number) =>
	db.prepare('DELETE FROM push WHERE session_id = ?').run(sessionId);
export const isSubscribed = (db: Db, sessionId: number): boolean =>
	db.prepare('SELECT 1 FROM push WHERE session_id = ?').get(sessionId) !== undefined;
export const subscriptionsOf = (db: Db, userId: number): Subscription[] =>
	db
		.prepare<[number], { endpoint: string; p256dh: string; auth: string }>(
			'SELECT endpoint, p256dh, auth FROM push JOIN session ON session.id = session_id WHERE user_id = ?'
		)
		.all(userId)
		.map(({ endpoint, ...keys }) => ({ endpoint, keys }));

interface How {
	/** Seconds the service keeps it for a device that is off. */
	ttl: number;
	urgent?: boolean;
	/** While the device is off, only the last one with it is kept. */
	topic?: string;
}

/** Encrypted for that browser: the service that carries it cannot read it. */
export async function sendPush(
	db: Db,
	to: Subscription,
	payload: Payload,
	{ ttl, urgent, topic }: How,
	origin: string
): Promise<'sent' | 'gone' | 'failed'> {
	try {
		const { endpoint, headers, body } = generateRequestDetails(to, JSON.stringify(payload), {
			// It has to be https, which is only not so when trying the app on the own machine.
			vapidDetails: { subject: origin.replace(/^http:/, 'https:'), ...pushKeys(db) },
			TTL: Math.max(0, Math.round(ttl)),
			urgency: urgent ? 'high' : 'normal',
			...(topic && { topic })
		});
		const sent = new Headers();
		for (const [name, value] of Object.entries(headers))
			if (name !== 'Content-Length') sent.set(name, String(value));
		const response = await fetch(endpoint, {
			method: 'POST',
			headers: sent,
			body: new Uint8Array(body),
			redirect: 'error',
			signal: AbortSignal.timeout(10_000)
		});
		await response.body?.cancel();
		if (response.ok) return 'sent';
		if (response.status === 404 || response.status === 410) {
			db.prepare('DELETE FROM push WHERE endpoint = ?').run(to.endpoint);
			return 'gone';
		}
		console.error('Notice refused by its service:', new URL(endpoint).host, response.status);
	} catch (error) {
		console.error('Notice could not be sent:', error);
	}
	return 'failed';
}
