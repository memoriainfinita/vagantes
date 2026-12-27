import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { dev } from '$app/env';
import { createTransport, type Transporter } from 'nodemailer';

export interface Letter {
	subject: string;
	text: string;
}

const folder = () => process.env.MAIL_DIR || (dev && !process.env.SMTP_URL ? 'data/mail' : '');
let transport: Transporter | undefined;

/** Fails when the message could not be handed over, so whoever waits for it can be told. */
export async function sendMail(to: string, { subject, text }: Letter) {
	const dir = folder();
	if (dir) {
		await mkdir(dir, { recursive: true });
		const file = join(dir, `${Date.now()}-${randomUUID()}.txt`);
		await writeFile(file, `To: ${to}\nSubject: ${subject}\n\n${text}`);
		if (dev) console.log(`Email not sent, saved in ${file}`);
		return;
	}
	const { SMTP_URL, MAIL_FROM } = process.env;
	if (!SMTP_URL || !MAIL_FROM) throw new Error('SMTP_URL and MAIL_FROM are needed to send email');
	transport ??= createTransport({
		url: SMTP_URL,
		connectionTimeout: 10_000,
		greetingTimeout: 10_000,
		socketTimeout: 20_000
	});
	await transport.sendMail({ from: MAIL_FROM, to: { name: '', address: to }, subject, text });
}
