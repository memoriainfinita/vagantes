import { Guarded } from './globals.ts';
import { server } from 'demo:server';
import { bytesOf, load } from './database.ts';
import { demo, use, type Saved } from './state.ts';

declare const self: ServiceWorkerGlobalScope;
declare const BASE: string;
declare const FILES: string[];
declare const VERSION: string;

const DAY = 86_400_000;
/** The invented jams are dated from the first day. After a week almost all of them are over. */
const LASTS = 7 * DAY;
const CACHE = `vagantes-demo-${VERSION}`;
const files = new Set([...FILES].map((file) => encodeURI(`${BASE}/${file}`)));

// ------------------------------------------------------------------- storage

const store = <T>(mode: IDBTransactionMode, use: (store: IDBObjectStore) => IDBRequest) =>
	new Promise<T>((done, fail) => {
		const opening = indexedDB.open(`vagantes-demo${BASE}`, 1);
		opening.onupgradeneeded = () => opening.result.createObjectStore('state');
		opening.onerror = () => fail(opening.error!);
		opening.onsuccess = () => {
			const db = opening.result;
			const transaction = db.transaction('state', mode);
			const request = use(transaction.objectStore('state'));
			transaction.oncomplete = () => {
				db.close();
				done(request.result as T);
			};
			transaction.onabort = () => {
				db.close();
				fail(transaction.error!);
			};
		};
	});

let pending = false;
let writing: Promise<unknown> = Promise.resolve();
/** Stores what changed. One after another, so an old state never replaces a newer one. */
const keep = () =>
	(writing = writing.then(async () => {
		if (!pending) return;
		pending = false;
		try {
			await store('readwrite', (s) => s.put({ ...demo.saved, db: bytesOf() }, 'saved'));
			for (const page of await self.clients.matchAll({ type: 'window' })) page.postMessage('news');
		} catch (error) {
			console.error('The demo could not be stored:', error);
		}
	}));
demo.changed = () => {
	pending = true;
	// What the clock brings has no request to wait for it.
	setTimeout(() => void keep());
};

let ready: Promise<void> | undefined;
const start = () =>
	(ready ??= (async () => {
		const before = await store<Saved | undefined>('readonly', (s) => s.get('saved'));
		use(before && Date.now() - before.made < LASTS ? before : undefined);
		await load(`${BASE}/sqlite3.wasm`, demo.saved.db);
		await server.init({ env: {} });
	})().catch((error: unknown) => {
		ready = undefined;
		throw error;
	}));

// ------------------------------------------------------------------ requests

/** The request as it would have reached a server. */
async function arrived(request: Request): Promise<Request> {
	const headers = new Headers(request.headers);
	headers.set(
		'cookie',
		Object.entries(demo.saved.cookies)
			.map(([name, value]) => `${name}=${value}`)
			.join('; ')
	);
	headers.set('accept-language', self.navigator.languages.join(','));
	headers.set('user-agent', self.navigator.userAgent);
	const writes = !['GET', 'HEAD'].includes(request.method);
	if (writes) headers.set('origin', request.referrer ? new URL(request.referrer).origin : 'null');
	const copy = new Request(request.url, {
		method: request.method,
		headers: request.headers,
		body: writes ? await request.arrayBuffer() : null,
		signal: request.signal
	});
	Object.defineProperty(copy, 'headers', { value: headers });
	return copy;
}

function keepCookies(headers: Headers) {
	for (const line of headers.getSetCookie()) {
		const [pair, ...rest] = line.split(/;\s*/);
		const at = pair.indexOf('=');
		const name = pair.slice(0, at);
		if (rest.some((part) => /^max-age=0$/i.test(part))) delete demo.saved.cookies[name];
		else demo.saved.cookies[name] = pair.slice(at + 1);
		pending = true;
	}
}

async function answer(request: Request): Promise<Response> {
	await start();
	const response = await server.respond(await arrived(request), {
		getClientAddress: () => '127.0.0.1'
	});
	keepCookies(response.headers);
	// Before answering: the browser may stop this at any moment afterwards.
	await keep();
	const headers = new Headers(response.headers);
	headers.delete('set-cookie');
	const location = headers.get('location');
	if (location) headers.set('location', new URL(location, request.url).href);
	const { status, statusText } = response;
	return new Guarded(response.body, { status, statusText, headers });
}

self.addEventListener('install', (event) => {
	const prepare = async () => {
		const cache = await caches.open(CACHE);
		await cache.addAll([...files].map((file) => new Request(file, { cache: 'no-cache' })));
		await self.skipWaiting();
	};
	event.waitUntil(prepare());
});
self.addEventListener('activate', (event) => {
	const take = async () => {
		for (const name of await caches.keys())
			if (name.startsWith('vagantes-demo-') && name !== CACHE) await caches.delete(name);
		await self.clients.claim();
	};
	event.waitUntil(take());
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	const url = new URL(request.url);
	if (url.origin !== self.location.origin || !`${url.pathname}/`.startsWith(`${BASE}/`)) return;
	if (files.has(url.pathname))
		event.respondWith(caches.match(url.pathname).then((kept) => kept ?? fetch(request)));
	else event.respondWith(answer(request));
});
