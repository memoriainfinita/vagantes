export interface Mail {
	to: string;
	subject: string;
	text: string;
	at: number;
}
/** All there is between visits. It never leaves the browser. */
export interface Saved {
	db: Uint8Array | null;
	mails: Mail[];
	cookies: Record<string, string>;
	/** When it was started, since the invented jams are dated from that day. */
	made: number;
}
const MOST = 30;

/** It opens in Lisbon, where the invented jams are. */
const fresh = (): Saved => ({
	db: null,
	mails: [],
	cookies: { city: '2267057' },
	made: Date.now()
});
/** The app and the worker are built apart, so this module is there twice and they share it here. */
const shared = globalThis as typeof globalThis & {
	demo?: { saved: Saved; changed: () => void };
};
export const demo = (shared.demo ??= { saved: fresh(), changed: () => {} });

/** Something is different: it has to be stored and the open pages told. */
export const touch = () => demo.changed();
export const use = (value: Saved | undefined) => {
	demo.saved = value ?? fresh();
};
export function keepMail(mail: Mail) {
	demo.saved.mails = [mail, ...demo.saved.mails].slice(0, MOST);
	touch();
}
