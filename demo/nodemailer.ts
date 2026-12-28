import { keepMail } from './state.ts';

interface Message {
	to: { address: string };
	subject: string;
	text: string;
}
/** Emails stay in the page, where the demo shows them. */
export const createTransport = () => ({
	sendMail: ({ to, subject, text }: Message) => {
		keepMail({ to: to.address, subject, text, at: Date.now() });
		return Promise.resolve();
	}
});
