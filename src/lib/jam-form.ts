// What a jam form holds, as it is typed. Shared by the page and the server.
export interface JamValues {
	title: string;
	description: string;
	genres: string[];
	needs: string[];
	level: string;
	languages: string[];
	equipment: string[];
	cost: string;
	when: 'date' | 'now';
	day: string;
	time: string;
	end: string;
	recurrence: string;
	area: string;
	address: string;
	/** 'latitude, longitude' */
	point: string;
	capacity: string;
	unlimited: boolean;
	approval: boolean;
	visibility: string;
}

export const TITLE_LENGTH = 60;
export const DESCRIPTION_LENGTH = 600;
export const AREA_LENGTH = 60;
export const ADDRESS_LENGTH = 120;
export const MAX_SEATS = 40;
export const MAX_KM_FROM_CITY = 50;

export type JamField =
	'title' | 'genres' | 'day' | 'time' | 'end' | 'area' | 'address' | 'point' | 'capacity';
export type JamProblem =
	| 'missing'
	| 'genres'
	| 'date'
	| 'past'
	| 'farAhead'
	| 'needsEnd'
	| 'point'
	| 'farAway'
	| 'capacity'
	| 'taken';
export type JamProblems = Partial<Record<JamField, JamProblem>>;

export function parsePoint(text: string): { lat: number; lon: number } | null {
	const match = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(text);
	if (!match) return null;
	const [lat, lon] = [Number(match[1]), Number(match[2])];
	return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}
export const writePoint = ({ lat, lon }: { lat: number; lon: number }) =>
	`${lat.toFixed(5)}, ${lon.toFixed(5)}`;

export const emptyValues = (today: string): JamValues => ({
	title: '',
	description: '',
	genres: [],
	needs: [],
	level: 'all',
	languages: [],
	equipment: [],
	cost: 'free',
	when: 'date',
	day: today,
	time: '20:00',
	end: '',
	recurrence: '',
	area: '',
	address: '',
	point: '',
	capacity: '5',
	unlimited: false,
	approval: true,
	visibility: 'public'
});
