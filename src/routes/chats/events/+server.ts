import { signedIn } from '#lib/server/access.ts';
import { listSessions } from '#lib/server/accounts.ts';
import { db } from '#lib/server/db.ts';
import { listen } from '#lib/server/live.ts';
import type { RequestHandler } from './$types';

const BEAT = 25_000;

/** Stays open and says when there is something new. */
export const GET: RequestHandler = (event) => {
	const { user, sessionId } = signedIn(event);
	const encoder = new TextEncoder();
	let stop = () => {};
	let full = false;
	const stream = new ReadableStream<Uint8Array>({
		start(controller) {
			const write = (text: string) => controller.enqueue(encoder.encode(text));
			const close = () => {
				stop();
				controller.close();
			};
			const forget = listen(user.id, { tell: () => write('data: new\n\n'), close });
			if (!forget) {
				full = true;
				controller.close();
				return;
			}
			// Keeps proxies from closing it, and ends it when the session was closed elsewhere.
			const beat = setInterval(() => {
				if (listSessions(db(), user.id).some((s) => s.id === sessionId)) write(':\n\n');
				else close();
			}, BEAT);
			beat.unref();
			stop = () => {
				clearInterval(beat);
				forget();
			};
			write('retry: 5000\n\n');
		},
		cancel: () => stop()
	});
	// With an error the browser does not try again.
	if (full) return new Response(null, { status: 429 });
	return new Response(stream, {
		headers: {
			'content-type': 'text/event-stream',
			'cache-control': 'no-store',
			'x-accel-buffering': 'no'
		}
	});
};
