import { error, redirect, type Cookies, type RequestEvent } from '@sveltejs/kit';
import { dev } from '$app/env';
import {
	CHALLENGE_LENGTH,
	SESSION_LENGTH,
	type Confirmed,
	type Issued,
	type User
} from './accounts.ts';
import { letters } from './letters.ts';
import { mailsPerEmail, mailsPerNetwork, network } from './limits.ts';
import { sendMail } from './mail.ts';

const PENDING = 'pending';
const SESSION = 'session';

export type AccessProblem = 'tooMany' | 'mail' | 'code';

/** The address in emails. Never the one the request claims, which anyone can forge. */
export function publicOrigin(url: URL): string {
	const { ORIGIN } = process.env;
	if (ORIGIN) return new URL(ORIGIN).origin;
	if (dev) return url.origin;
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
	// Both are counted, whichever fails.
	const allowed = [mailsPerNetwork(network(event.getClientAddress())), mailsPerEmail(email)];
	if (allowed.includes(false)) return 'tooMany';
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
	redirect(303, confirmed.back);
}

export function signedIn({ locals, url }: RequestEvent): { user: User; sessionId: number } {
	if (locals.session) {
		if (locals.session.suspended && !/^\/(account|reports)(\/|$)/.test(url.pathname))
			redirect(303, '/reports');
		return locals.session;
	}
	const back = new URL(url);
	// The name of a form action, which is not an address to go back to.
	for (const name of [...back.searchParams.keys()])
		if (name.startsWith('/')) back.searchParams.delete(name);
	redirect(303, `/login?back=${encodeURIComponent(back.pathname + back.search)}`);
}

/** Whoever attends reports. For the rest, those pages do not exist. */
export function asAdmin(event: RequestEvent): User {
	const { user } = signedIn(event);
	if (user.role !== 'admin') error(404, 'Not found');
	return user;
}
