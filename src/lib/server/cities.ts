import type { Lang } from '#lib/keys.ts';
import type { Db } from './db.ts';

export interface City {
	id: number;
	slug: string;
	name: string;
	region: string;
	country: string;
	lat: number;
	lon: number;
	tz: string;
}

/** Lowercase, without accents or punctuation, so 'São Paulo' and 'sao paulo' match. */
export const normalize = (s: string) =>
	s
		.normalize('NFKD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, ' ')
		.trim();

type Row = Omit<City, 'slug'>;
const withSlug = (row: Row): City => ({
	...row,
	slug: `${normalize(row.name).replaceAll(' ', '-')}-${row.id}`
});

/** What someone typed as a city: the one it is, or those it could be, if any. */
export function resolveCity(
	db: Db,
	typed: string,
	chosen: string,
	lang: Lang,
	current?: City | null
): { city: City } | { options: City[] } {
	if (current && !chosen && normalize(typed) === normalize(current.name)) return { city: current };
	const found = searchCities(db, typed, lang, 20);
	const picked = found.find((c) => String(c.id) === chosen);
	if (picked) return { city: picked };
	const exact = found.filter((c) => normalize(c.name) === normalize(typed));
	if (exact.length === 1) return { city: exact[0] };
	return { options: exact.length ? exact : found };
}

const COLUMNS = `c.id, coalesce(n.name, c.name) AS name, c.region, c.country, c.lat, c.lon, c.tz`;

export function cityById(db: Db, id: number, lang: Lang): City | undefined {
	const row = db
		.prepare<[string, number], Row>(
			`SELECT ${COLUMNS} FROM city c LEFT JOIN city_name n ON n.city_id = c.id AND n.lang = ? WHERE c.id = ?`
		)
		.get(lang, id);
	return row && withSlug(row);
}

/** The number at the end is what identifies the city; the name is only for people. */
export const idFromSlug = (slug: string) => Number(/(?:^|-)(\d{1,12})$/.exec(slug)?.[1] ?? NaN);

export function searchCities(db: Db, query: string, lang: Lang, limit = 12): City[] {
	const q = normalize(query);
	if (q.length < 2) return [];
	return db
		.prepare<[string, string, string, string, number], Row>(
			`SELECT ${COLUMNS} FROM (
				SELECT city_id, max(alias = ?) AS exact FROM city_alias
				WHERE alias >= ? AND alias < ? GROUP BY city_id
			) a JOIN city c ON c.id = a.city_id LEFT JOIN city_name n ON n.city_id = c.id AND n.lang = ?
			ORDER BY a.exact DESC, c.population DESC, c.id LIMIT ?`
		)
		.all(q, q, `${q}\u{10ffff}`, lang, limit)
		.map(withSlug);
}
