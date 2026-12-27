/** What people can be told of, each one on its own. Stored as keys. */
export const NOTICES = ['reminder', 'change', 'seat', 'free', 'invite', 'jams', 'chat'] as const;
export type NoticeKind = (typeof NOTICES)[number];

/** Of new jams, around the city. */
export const FOLLOW_KM = 25;
export const MAX_FOLLOWS = 20;

/** What the service worker receives. */
export interface Payload {
	title: string;
	body: string;
	path: string;
	/** One with the same tag takes the place of the one before. */
	tag: string;
	lang: string;
}
