// Writes cities.json from the database of the app, which has to have the cities (`pnpm cities`).
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { dbFile, openDb } from '../src/lib/server/db.ts';

const MIN_POPULATION = 100_000;
const db = openDb(dbFile());
const zones: string[] = [];
const zone = (name: string) => {
	if (!zones.includes(name)) zones.push(name);
	return zones.indexOf(name);
};
const cities = db
	.prepare<[number], Record<string, string | number | null>>(
		`SELECT city.*, es.name AS es, en.name AS en FROM city
		LEFT JOIN city_name es ON es.city_id = city.id AND es.lang = 'es'
		LEFT JOIN city_name en ON en.city_id = city.id AND en.lang = 'en'
		WHERE population >= ? ORDER BY population DESC`
	)
	.all(MIN_POPULATION)
	.map((c) => [
		...[c.id, c.name, c.region, c.country, c.lat, c.lon],
		zone(String(c.tz)),
		...[c.population, c.es, c.en]
	]);
db.close();
const lines = cities.map((city) => JSON.stringify(city)).join(',\n');
writeFileSync(
	join(import.meta.dirname, 'cities.json'),
	`{"source":"GeoNames, CC BY 4.0","zones":${JSON.stringify(zones)},"cities":[\n${lines}\n]}\n`
);
console.log(`${cities.length} cities`);
