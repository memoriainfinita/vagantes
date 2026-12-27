// What the forms of a profile hold, as it is typed. Shared by the page and the server.
export interface ProfileValues {
	name: string;
	instruments: string[];
	genres: string[];
	languages: string[];
	level: string;
	city: string;
	bio: string;
	links: string;
}
export type ProfileProblems = Partial<
	Record<'name' | 'city' | 'links', 'name' | 'city' | 'which' | 'links'>
>;

export interface TripValues {
	tripCity: string;
	first: string;
	last: string;
	note: string;
}
export type TripProblems = Partial<
	Record<'tripCity' | 'first' | 'last', 'city' | 'which' | 'date' | 'past' | 'order' | 'farAhead'>
>;

export const BIO_LENGTH = 300;
export const NOTE_LENGTH = 80;
export const MAX_LINKS = 5;
export const MAX_TRIPS = 5;
