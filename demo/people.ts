import type { Db } from '#lib/server/db.ts';
import { normalize } from '#lib/server/cities.ts';
import { insertExamples } from '#lib/server/examples.ts';
import { fileReport } from '#lib/server/reports.ts';
import { enterRoom, send } from '#lib/server/rooms.ts';
import { join } from '#lib/server/seats.ts';
import cities from './cities.json' with { type: 'json' };

const HOUR = 3_600_000;
/** Whoever uses the demo writes their own address, which is never one of these. */
export const INVENTED = '@demo.example';

/** The invented city life, the first time. After that, what there was. */
export function prepare(db: Db, now = Date.now()) {
	if (db.prepare('SELECT 1 FROM user LIMIT 1').get()) return;
	db.transaction(() => {
		insertCities(db);
		insertExamples(db, now);
		db.prepare(
			`INSERT INTO user (name, email, role, created_at) VALUES ('Eva', 'eva@demo.example', 'admin', ?)`
		).run(now);
		const people = db
			.prepare<[], { id: number; name: string }>(`SELECT id, name FROM user WHERE name <> ''`)
			.all();
		// Long enough here not to have the limits of new accounts.
		const settle = db.prepare('UPDATE user SET email = ?, created_at = ? WHERE id = ?');
		for (const { id, name } of people)
			settle.run(normalize(name) + INVENTED, now - 90 * 24 * HOUR, id);
		const who = (name: string) => people.find((person) => person.name === name)!.id;
		const seats = db.prepare<[], { jam: number; user: number }>(
			`SELECT jam_id AS jam, user_id AS user FROM seat JOIN occurrence ON occurrence.id = occurrence_id`
		);
		for (const { jam, user } of seats.all()) enterRoom(db, jam, user, now);

		const jam = (title: string) =>
			db
				.prepare<[string], { id: number; occurrence: number; room: number }>(
					`SELECT jam.id, occurrence.id AS occurrence, room.id AS room FROM jam
					JOIN occurrence ON occurrence.jam_id = jam.id JOIN room ON room.jam_id = jam.id
					WHERE title = ?`
				)
				.get(title)!;
		const bossa = jam('Bossa y lo que salga');
		send(db, who('Rui'), { room: bossa.room }, '¿Llevo la guitarra de nailon?', now - 5 * HOUR);
		send(db, who('Olga'), { room: bossa.room }, 'Sí, y yo el contrabajo.', now - 4 * HOUR);
		join(db, bossa.occurrence, who('Nuno'), now - 3 * HOUR);
		const folk = jam('Folk de cocina');
		send(db, who('Aiko'), { room: folk.room }, 'Llevo una canción de Okinawa.', now - 2 * HOUR);
		fileReport(
			db,
			{
				reporterId: who('Pau'),
				email: null,
				lang: 'es',
				reason: 'other',
				text: 'La dirección no existe. Fuimos y no había nadie.',
				jamId: jam('Electrónica con cables').id
			},
			now - HOUR
		);
		// Those notices are from before anyone looked.
		db.exec('DELETE FROM notice');
	}).immediate();
}

/** All at once: one by one they took most of the time it needs to open for the first time. */
function insertCities(db: Db) {
	const rows = cities.cities as [
		number,
		string,
		string,
		string,
		number,
		number,
		number,
		number,
		string | null,
		string | null
	][];
	const insert = (into: string, columns: number, values: unknown[][]) => {
		const each = Array.from({ length: columns }, (_, i) => `value ->> ${i}`).join(', ');
		db.prepare(`INSERT OR IGNORE INTO ${into} SELECT ${each} FROM json_each(?)`).run(
			JSON.stringify(values)
		);
	};
	insert(
		'city',
		8,
		rows.map(([id, name, region, country, lat, lon, zone, population]) => [
			...[id, name, region, country, lat, lon],
			...[cities.zones[zone], population]
		])
	);
	insert(
		'city_name',
		3,
		rows.flatMap(([id, , , , , , , , es, en]) => [
			...(es ? [[id, 'es', es]] : []),
			...(en ? [[id, 'en', en]] : [])
		])
	);
	insert(
		'city_alias',
		2,
		rows.flatMap(([id, name, , , , , , , es, en]) =>
			[name, es, en].flatMap((text) => (text ? [[normalize(text), id]] : []))
		)
	);
}
