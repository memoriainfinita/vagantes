import { fail, type RequestEvent } from '@sveltejs/kit';
import { MESSAGE_LENGTH } from '#lib/chat.ts';
import { signedIn } from './access.ts';
import { db } from './db.ts';
import { textOf } from './form.ts';
import { clean } from './jam-form.ts';
import { messagesPerUser } from './limits.ts';
import { ring } from './live.ts';
import { send } from './rooms.ts';

/** Sends what was typed. Leads to the chat it went to, or to what went wrong. */
export async function sendTyped(event: RequestEvent, to: { room: number } | { person: number }) {
	const { user } = signedIn(event);
	const typed = textOf(await event.request.formData(), 'text');
	const text = clean(typed, MESSAGE_LENGTH, true);
	if (!text) return fail(400, { typed, refusal: 'empty' as const });
	if (!messagesPerUser(String(user.id))) return fail(429, { typed, refusal: 'tooFast' as const });
	const sent = send(db(), user.id, to, text);
	if (sent.refusal) return fail(409, { typed, refusal: sent.refusal });
	ring(sent.heard);
	return sent.room;
}
