import type { Lang } from '#lib/keys.ts';
import { letters, type Letters } from './letters.ts';
import { sendMail, type Letter } from './mail.ts';

/** Writes to someone about something already done, so a failure is only noted. */
export function notify(
	{ email, lang }: { email: string; lang: Lang },
	write: (l: Letters) => Letter
) {
	sendMail(email, write(letters[lang])).catch((error: unknown) =>
		console.error('Email could not be sent:', error)
	);
}
