import { error, redirect, type Cookies, type RequestEvent } from '@sveltejs/kit';
import { dev } from '$app/env';
import { resolve } from '$app/paths';
import {
	CHALLENGE_LENGTH,
	SESSION_LENGTH,
	type Confirmed,
	type Issued,
	type User
} from './accounts.ts';
import { letters } from './letters.ts';
import { mailsPerNetwork, mayMail, network } from './limits.ts';
import { sendMail } from './mail.ts';

const PENDING = 'pending';
const SESSION = 'session';

export type AccessProblem = 'tooMany' | 'mail' | 'code';

/** Where the app hangs from in its site. Empty when it is at the root. */
export const BASE = resolve('/').replace(/\/$/, '');

/** The address in emails. Never the one the request claims, which anyone can forge. */
export function publicOrigin(url: URL): string {
	const { ORIGIN } = process.env;
	if (ORIGIN) return new URL(ORIGIN).origin + BASE;
	if (dev) return url.origin + BASE;
	throw new Error('ORIGIN is needed to write links to this instance');
}

export const pendingToken = (cookies: Cookies) => cookies.get(PENDING) ?? '';

/**
 * Sends the email that confirms an address and leaves the browser waiting for its code.
 * It answers the same, and takes as long, whether or not there is an account.
 */
export async function askToConfirm(
	event: RequestEvent,
	email: string,
	start: () => Issued | null
): Promise<AccessProblem | null> {
	const from = network(event.getClientAddress());
	// In this order: whoever may send no more does not spend what others may receive.
	if (!mailsPerNetwork(from) || !mayMail(email, from)) return 'tooMany';
	try {
		const origin = publicOrigin(event.url);
		const issued = start();
		if (!issued) return 'code';
		await sendMail(email, letters[event.locals.lang].challenge(issued, origin));
		event.cookies.set(PENDING, issued.browser, { maxAge: CHALLENGE_LENGTH / 1000 });
		return null;
	} catch (reason) {
		console.error('Email could not be sent:', reason);
		return 'mail';
	}
}

export const setSession = (cookies: Cookies, value: string) =>
	cookies.set(SESSION, value, { maxAge: SESSION_LENGTH / 1000 });
export const sessionToken = (cookies: Cookies) => cookies.get(SESSION);
export const dropSession = (cookies: Cookies) => cookies.delete(SESSION);

/** After a code or link was right: signs in and goes back to where the person was. */
export function welcome({ cookies }: RequestEvent, confirmed: Confirmed): never {
	cookies.delete(PENDING);
	if (confirmed.session) setSession(cookies, confirmed.session);
	const { back } = confirmed;
	redirect(303, BASE && !back.startsWith(`${BASE}/`) ? BASE + back : back);
}

export function signedIn({ locals, route, url }: RequestEvent): { user: User; sessionId: number } {
	if (locals.session) {
		if (locals.session.suspended && !/^\/(account|reports)(\/|$)/.test(route.id ?? ''))
			redirect(303, resolve('/reports'));
		return locals.session;
	}
	const back = new URL(url);
	// The name of a form action, which is not an address to go back to.
	for (const name of [...back.searchParams.keys()])
		if (name.startsWith('/')) back.searchParams.delete(name);
	redirect(303, `${resolve('/login')}?back=${encodeURIComponent(back.pathname + back.search)}`);
}

/** Whoever attends reports. For the rest, those pages do not exist. */
export function asAdmin(event: RequestEvent): User {
	const { user } = signedIn(event);
	if (user.role !== 'admin') error(404, 'Not found');
	return user;
}
