// Stored in the database as keys and translated when shown.
export const GENRES = [
	'jazz',
	'blues',
	'funk',
	'rock',
	'folk',
	'flamenco',
	'son',
	'bossa',
	'electronic',
	'classical',
	'other'
] as const;
export const INSTRUMENTS = [
	'voice',
	'guitar',
	'bass',
	'doubleBass',
	'drums',
	'percussion',
	'piano',
	'keyboard',
	'synth',
	'drumMachine',
	'violin',
	'flute',
	'sax',
	'trumpet',
	'other'
] as const;
export const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export const EQUIPMENT = [
	'drums',
	'piano',
	'keyboard',
	'guitarAmp',
	'bassAmp',
	'pa',
	'mics'
] as const;
export const COSTS = ['free', 'drink', 'paid'] as const;
export const RECURRENCES = ['weekly', 'biweekly', 'monthly'] as const;
/** Languages that people can say are spoken at a jam. */
export const SPOKEN = [
	'es',
	'en',
	'pt',
	'fr',
	'it',
	'de',
	'nl',
	'ca',
	'eu',
	'gl',
	'pl',
	'uk',
	'ru',
	'tr',
	'ar',
	'zh',
	'ja'
] as const;
export const LANGS = ['es', 'en'] as const;
export const THEMES = ['system', 'light', 'dark'] as const;
export const VIEWS = ['posters', 'lines'] as const;
export const WHENS = ['today', 'weekend', 'week', 'month'] as const;
export const RADII = [1, 3, 10, 25, 50] as const;

export type Genre = (typeof GENRES)[number];
export type Instrument = (typeof INSTRUMENTS)[number];
export type Level = (typeof LEVELS)[number];
export type Equipment = (typeof EQUIPMENT)[number];
export type Cost = (typeof COSTS)[number];
export type Recurrence = (typeof RECURRENCES)[number];
export type Lang = (typeof LANGS)[number];
export type Theme = (typeof THEMES)[number];
export type View = (typeof VIEWS)[number];
export type When = (typeof WHENS)[number];

export function oneOf<T extends string>(list: readonly T[], value: unknown): T | undefined {
	return list.find((item) => item === value);
}
