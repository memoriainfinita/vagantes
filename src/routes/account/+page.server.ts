import { fail, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { askToConfirm, dropSession, publicOrigin, signedIn } from '#lib/server/access.ts';
import {
	INVITES,
	NEW_FOR,
	cancelInvite,
	closeOtherSessions,
	closeSession,
	createInvite,
	invitesLeft,
	isNew,
	listSessions,
	openInvites,
	parseEmail,
	startChange
} from '#lib/server/accounts.ts';
import { blockedBy, unblock } from '#lib/server/blocks.ts';
import { db } from '#lib/server/db.ts';
import { waitingReports } from '#lib/server/reports.ts';
import { readProfile } from '#lib/server/musicians.ts';
import { textOf } from '#lib/server/form.ts';
import { NEW_JAMS, NEW_VENUE_JAMS } from '#lib/server/venues.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => {
	const { user, sessionId } = signedIn(event);
	const now = Date.now();
	const origin = publicOrigin(event.url);
	return {
		now,
		id: user.id,
		name: user.name,
		blocked: blockedBy(db(), user.id),
		admin: user.role === 'admin',
		waiting: user.role === 'admin' ? waitingReports(db(), user.id) : 0,
		suspended: event.locals.session!.suspended,
		listed: readProfile(db(), user.id).instruments.length > 0,
		email: user.email,
		sessionId,
		sessions: listSessions(db(), user.id, now),
		newUntil: isNew(user, now) && user.role !== 'admin' ? user.createdAt + NEW_FOR : null,
		limits: { jams: NEW_JAMS, venues: NEW_VENUE_JAMS },
		invitesTotal: INVITES,
		invitesLeft: invitesLeft(db(), user, now),
		invites: openInvites(db(), user.id, now).map(({ id, code, expiresAt }) => ({
			id,
			url: `${origin}/join/${code}`,
			expiresAt
		}))
	};
};

const idIn = async (request: Request) => Number((await request.formData()).get('id')) || 0;

export const actions: Actions = {
	email: async (event) => {
		const { user } = signedIn(event);
		const typed = textOf(await event.request.formData(), 'email');
		const email = parseEmail(typed);
		if (!email) return fail(400, { problem: 'email' as const, email: typed });
		if (email === user.email) return fail(400, { problem: 'same' as const, email: typed });
		const problem = await askToConfirm(event, email, () => startChange(db(), user, email));
		if (problem) return fail(problem === 'tooMany' ? 429 : 502, { problem, email: typed });
		redirect(303, resolve('/code'));
	},
	close: async (event) => {
		const { user } = signedIn(event);
		closeSession(db(), user.id, await idIn(event.request));
		return { done: 'closed' as const };
	},
	closeOthers: (event) => {
		const { user, sessionId } = signedIn(event);
		closeOtherSessions(db(), user.id, sessionId);
		return { done: 'othersClosed' as const };
	},
	leave: (event) => {
		const { user, sessionId } = signedIn(event);
		closeSession(db(), user.id, sessionId);
		dropSession(event.cookies);
		redirect(303, resolve('/'));
	},
	unblock: async (event) => {
		const { user } = signedIn(event);
		unblock(db(), user.id, await idIn(event.request));
		return { done: 'unblocked' as const };
	},
	invite: (event) => {
		const { user } = signedIn(event);
		if (event.locals.session!.suspended) return fail(403);
		if (!createInvite(db(), { user })) return fail(403);
		return { done: 'invited' as const };
	},
	cancel: async (event) => {
		const { user } = signedIn(event);
		cancelInvite(db(), user.id, await idIn(event.request));
		return { done: 'withdrawn' as const };
	}
};
