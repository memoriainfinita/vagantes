import { error, fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { oneOf } from '#lib/keys.ts';
import { REASONS, REPORT_LENGTH } from '#lib/reports.ts';
import { publicOrigin, signedIn } from '#lib/server/access.ts';
import { parseEmail } from '#lib/server/accounts.ts';
import { block } from '#lib/server/blocks.ts';
import { db } from '#lib/server/db.ts';
import { textOf } from '#lib/server/form.ts';
import { clean } from '#lib/server/jam-form.ts';
import { getJam } from '#lib/server/jams.ts';
import { mayMail, network, reportsPerNetwork, reportsPerUser } from '#lib/server/limits.ts';
import { getMusician } from '#lib/server/musicians.ts';
import { postLetter } from '#lib/server/notices.ts';
import { admins, fileReport } from '#lib/server/reports.ts';
import { readRoom, type Message } from '#lib/server/rooms.ts';
import type { Actions, PageServerLoad } from './$types';

interface Subject {
	name: string;
	/** Null when it is a venue asking not to be listed. */
	kind: 'person' | 'jam' | 'chat' | 'venue';
	personId?: number;
	jamId?: number;
	room?: number;
	/** Those of others in the chat, to choose the ones to send. */
	messages: Message[];
	back: string;
}
/** What is being reported, as far as whoever reports may see it. */
function subjectOf(event: RequestEvent): Subject {
	const q = event.url.searchParams;
	const id = (name: string) => Number(q.get(name)) || 0;
	if (q.has('jam')) {
		const jam = getJam(db(), id('jam'), undefined, event.locals.session?.user.id ?? null);
		if (!jam) error(404, 'Not found');
		const kind = q.has('venue') && jam.kind === 'venue' ? 'venue' : 'jam';
		return {
			name: jam.title,
			kind,
			jamId: jam.id,
			messages: [],
			back: resolve('/j/[id=id]', { id: jam.id })
		};
	}
	const { user } = signedIn(event);
	if (q.has('chat')) {
		const room = readRoom(db(), id('chat'), user.id, { everyone: true });
		if (!room) error(404, 'Not found');
		return {
			name: room.name,
			kind: room.jamId === null ? 'person' : 'chat',
			personId: room.otherId ?? undefined,
			jamId: room.jamId ?? undefined,
			room: room.id,
			messages: room.messages.filter((m) => !m.mine),
			back: resolve('/chats/[id=id]', { id: room.id })
		};
	}
	const person = getMusician(db(), id('person'), event.locals.lang, user.id);
	if (!person || person.id === user.id) error(404, 'Not found');
	return {
		name: person.name,
		kind: 'person',
		personId: person.id,
		messages: [],
		back: resolve('/m/[id=id]', { id: person.id })
	};
}

export const load: PageServerLoad = (event) => {
	const { name, kind, messages, back } = subjectOf(event);
	return { name, kind, messages, back, signedIn: event.locals.session !== null };
};

export const actions: Actions = {
	default: async (event) => {
		const subject = subjectOf(event);
		const user = event.locals.session?.user ?? null;
		const form = await event.request.formData();
		const typed = {
			reason: textOf(form, 'reason'),
			text: textOf(form, 'text'),
			email: textOf(form, 'email'),
			messages: form.getAll('message').map(Number),
			block: form.has('block')
		};
		const venue = subject.kind === 'venue';
		const reason = venue ? 'venue' : oneOf(REASONS, typed.reason);
		const text = clean(typed.text, REPORT_LENGTH, true);
		const email = parseEmail(typed.email);
		const problems = {
			reason: !reason,
			text: !text,
			// Whoever has no account may leave one; a venue must, to be asked if needed.
			email: !user && !email && (venue || typed.email.trim() !== ''),
			messages: false,
			tooMany: false
		};
		if (!reason || Object.values(problems).includes(true)) return fail(400, { typed, problems });
		const from = network(event.getClientAddress());
		const allowed = user ? reportsPerUser(String(user.id)) : reportsPerNetwork(from);
		if (!allowed) return fail(429, { typed, problems: { ...problems, tooMany: true } });
		const filed = fileReport(db(), {
			reporterId: user?.id ?? null,
			email,
			lang: event.locals.lang,
			reason,
			text,
			personId: subject.personId,
			jamId: subject.jamId,
			messages: subject.room ? { room: subject.room, ids: typed.messages } : undefined
		});
		if (filed.problem) return fail(400, { typed, problems: { ...problems, messages: true } });
		if (user && typed.block && subject.personId) block(db(), user.id, subject.personId);
		const origin = publicOrigin(event.url);
		for (const admin of admins(db()))
			postLetter(db(), admin, 'reportWaiting', `${origin}/admin/reports/${filed.id}`);
		// Counted, or it would serve to fill the inbox of someone else.
		if (!user && email && mayMail(email, from))
			postLetter(db(), { email, lang: event.locals.lang }, 'received', {
				venue,
				link: `${origin}/reports/${filed.code}`
			});
		redirect(
			303,
			user ? resolve('/reports?sent') : `${resolve('/reports/[code]', { code: filed.code })}?sent`
		);
	}
};
