// Fills the city tables from GeoNames (https://www.geonames.org, CC BY 4.0).
// Usage: node scripts/import-cities.ts [folder with files already downloaded]
import { Unzip, UnzipInflate } from 'fflate';
import { createReadStream, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { dbFile, openDb } from '../src/lib/server/db.ts';
import { normalize } from '../src/lib/server/cities.ts';
import { LANGS } from '../src/lib/keys.ts';

const SOURCE = 'https://download.geonames.org/export/dump/';
const folder = process.argv[2];

async function* bytes(file: string): AsyncGenerator<Uint8Array> {
	const local = folder && join(folder, file);
	if (local && existsSync(local)) {
		yield* createReadStream(local) as AsyncIterable<Uint8Array>;
		return;
	}
	const response = await fetch(SOURCE + file);
	if (!response.ok || !response.body) throw new Error(`${file}: ${response.status}`);
	yield* Readable.fromWeb(response.body as never) as AsyncIterable<Uint8Array>;
}

/** Contents of `entry` when the file is a zip, or of the file itself. */
async function* contents(file: string, entry?: string): AsyncGenerator<Uint8Array> {
	if (!entry) {
		yield* bytes(file);
		return;
	}
	const ready: Uint8Array[] = [];
	const unzip = new Unzip((item) => {
		if (item.name !== entry) return;
		item.ondata = (error, data) => {
			if (error) throw error;
			ready.push(data);
		};
		item.start();
	});
	unzip.register(UnzipInflate);
	for await (const chunk of bytes(file)) {
		unzip.push(chunk);
		yield* ready.splice(0);
	}
	unzip.push(new Uint8Array(0), true);
	yield* ready.splice(0);
}

async function* rows(file: string, entry?: string): AsyncGenerator<string[]> {
	const decoder = new TextDecoder();
	let rest = '';
	for await (const chunk of contents(file, entry)) {
		const lines = (rest + decoder.decode(chunk, { stream: true })).split('\n');
		rest = lines.pop()!;
		for (const line of lines) yield line.replace(/\r$/, '').split('\t');
	}
	if (rest) yield rest.split('\t');
}

const db = openDb(dbFile());
const regions = new Map<string, string>();
for await (const [code, name] of rows('admin1CodesASCII.txt')) regions.set(code, name);

const city = db.prepare(
	`INSERT INTO city (id, name, region, country, lat, lon, tz, population) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
	ON CONFLICT (id) DO UPDATE SET name = excluded.name, region = excluded.region, country = excluded.country,
		lat = excluded.lat, lon = excluded.lon, tz = excluded.tz, population = excluded.population`
);
const alias = db.prepare('INSERT OR IGNORE INTO city_alias VALUES (?, ?)');
const translated = db.prepare('INSERT OR REPLACE INTO city_name VALUES (?, ?, ?)');
const addAlias = (id: number, name: string) => {
	const text = normalize(name);
	if (text) alias.run(text, id);
};

const ids = new Set<number>();
// One transaction: a failed download leaves the previous data in place.
db.exec('BEGIN IMMEDIATE');
try {
	db.exec('DELETE FROM city_alias; DELETE FROM city_name');
	for await (const r of rows('cities500.zip', 'cities500.txt')) {
		const id = Number(r[0]);
		if (!id || !r[17]) continue;
		ids.add(id);
		const region = regions.get(`${r[8]}.${r[10]}`) ?? '';
		city.run(id, r[1], region, r[8], Number(r[4]), Number(r[5]), r[17], Number(r[14]) || 0);
		addAlias(id, r[1]);
		addAlias(id, r[2]);
	}
	console.log(`${ids.size} cities`);
	const best = new Map<string, number>();
	for await (const r of rows('alternateNamesV2.zip', 'alternateNamesV2.txt')) {
		const id = Number(r[1]);
		const lang = r[2];
		// Four letters are not languages but postal codes, links, airports...
		if (!ids.has(id) || !/^([a-z]{2,3}(-.*)?)?$/i.test(lang)) continue;
		addAlias(id, r[3]);
		if (!(LANGS as readonly string[]).includes(lang) || r[6] === '1' || r[7] === '1') continue;
		const rank = r[4] === '1' ? 3 : r[5] === '1' ? 1 : 2;
		const key = `${id} ${lang}`;
		if (rank <= (best.get(key) ?? 0)) continue;
		best.set(key, rank);
		translated.run(id, lang, r[3]);
	}
	if (ids.size < 100_000 || best.size < 1000)
		throw new Error('Files look incomplete: nothing was changed');
	db.exec('COMMIT');
	console.log(`${best.size} translated names`);
} catch (error) {
	db.exec('ROLLBACK');
	throw error;
} finally {
	db.close();
}
