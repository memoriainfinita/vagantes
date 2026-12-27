import type { Db } from './db.ts';
import { addDays, localNow } from './dates.ts';
import { normalize } from './cities.ts';
import { createJam, type NewJam } from './jams.ts';
import { addTrip, writeProfile, type Profile } from './musicians.ts';

export const LISBON = 2267057;
const DAY = 86_400_000;

/** Invented jams, places and people, for development and tests. */
export function insertExamples(db: Db, now = Date.now()) {
	db.prepare(
		`INSERT OR IGNORE INTO city VALUES (?, 'Lisbon', 'Lisbon', 'PT', 38.72509, -9.1498, 'Europe/Lisbon', 545923)`
	).run(LISBON);
	db.prepare(`INSERT OR IGNORE INTO city_name VALUES (?, 'es', 'Lisboa')`).run(LISBON);
	db.prepare(`INSERT OR IGNORE INTO city_name VALUES (?, 'en', 'Lisbon')`).run(LISBON);
	for (const name of ['Lisbon', 'Lisboa'])
		db.prepare('INSERT OR IGNORE INTO city_alias VALUES (?, ?)').run(normalize(name), LISBON);

	const person = db.prepare('INSERT INTO user (name, created_at) VALUES (?, ?)');
	const people = new Map(
		[
			'Inês',
			'Teo',
			'Marta',
			'Caetana',
			'Rui',
			'Olga',
			'Bram',
			'Lucía',
			'Nuno',
			'Aiko',
			'Pau',
			'Sam',
			'Jo'
		].map((name) => [name, Number(person.run(name, now).lastInsertRowid)])
	);
	const local = localNow('Europe/Lisbon', now);
	const today = local.slice(0, 10);
	const ago = localNow('Europe/Lisbon', now - 600_000);
	const later = localNow('Europe/Lisbon', now + 7_200_000).slice(11);
	const on = (days: number, time: string) => `${addDays(today, days)}T${time}`;

	const describe = (name: string, profile: Partial<Profile>) =>
		writeProfile(db, people.get(name)!, name, {
			cityId: LISBON,
			level: null,
			bio: '',
			links: [],
			instruments: [],
			genres: [],
			languages: [],
			...profile
		});
	describe('Olga', {
		instruments: ['doubleBass', 'bass'],
		genres: ['jazz', 'bossa'],
		level: 'advanced',
		bio: 'Contrabajo de jazz. Leo cifrado y me gusta tocar bajito.',
		links: ['https://example.org/olga'],
		languages: ['pt', 'es']
	});
	describe('Teo', {
		instruments: ['piano', 'percussion'],
		genres: ['son', 'funk'],
		level: 'advanced',
		bio: 'Organizo descargas en Arroios.'
	});
	describe('Sam', {
		instruments: ['synth', 'drumMachine'],
		genres: ['electronic'],
		level: 'intermediate',
		bio: 'Máquinas sin ordenador.'
	});
	describe('Nuno', {
		instruments: ['drums'],
		genres: ['rock', 'blues'],
		level: 'beginner',
		bio: 'Dos años tocando. Busco gente con paciencia.'
	});
	describe('Aiko', {
		cityId: null,
		instruments: ['violin'],
		genres: ['folk'],
		level: 'intermediate',
		bio: 'Violín de conservatorio aprendiendo a tocar sin partitura.'
	});
	addTrip(
		db,
		people.get('Aiko')!,
		{
			cityId: LISBON,
			first: addDays(today, -2),
			last: addDays(today, 6),
			note: 'Busco sesiones de folk por las tardes'
		},
		now
	);

	const jams: (Omit<NewJam, 'cityId' | 'kind' | 'organizerId'> & {
		who?: string[];
	})[] = [
		{
			who: ['Inês', 'Teo', 'Marta'],
			title: 'Trío busca batería',
			description:
				'Tenemos el local un par de horas y nos falta quien lleve el ritmo. Hay batería montada: trae baquetas.',
			starts: ago,
			endTime: later,
			area: 'Graça',
			address: 'Local de ensayo, portal 14',
			lat: 38.7165,
			lon: -9.1306,
			genres: ['funk'],
			needs: ['drums'],
			capacity: 4,
			languages: ['pt', 'es'],
			equipment: ['drums', 'bassAmp', 'guitarAmp'],
			cost: 'free'
		},
		{
			title: 'Jazz en el Sótano',
			description:
				'La casa pone trío de base y abre el escenario a las diez. Apúntate en la barra.',
			starts: on(1, '21:00'),
			recurrence: 'weekly',
			confirmedAt: now - 21 * DAY,
			area: 'Baixa',
			address: 'El Sótano, calle de ejemplo 12',
			lat: 38.7105,
			lon: -9.1385,
			genres: ['jazz'],
			equipment: ['piano', 'drums'],
			cost: 'drink'
		},
		{
			who: ['Caetana', 'Rui', 'Olga'],
			title: 'Bossa y lo que salga',
			description:
				'En mi casa, sin amplificar. Empezamos por los clásicos y luego cada uno propone un tema.',
			starts: on(1, '19:30'),
			endTime: '22:30',
			area: 'Campo de Ourique',
			address: 'Calle de ejemplo 40, 2.º izquierda',
			lat: 38.7171,
			lon: -9.1664,
			genres: ['bossa', 'jazz'],
			needs: ['doubleBass', 'percussion'],
			level: 'intermediate',
			capacity: 6,
			approval: true,
			languages: ['pt', 'en']
		},
		{
			who: ['Bram', 'Lucía', 'Nuno', 'Aiko', 'Pau'],
			title: 'Folk de cocina',
			description: 'Canciones de cada país alrededor de la mesa. Quien viene trae una.',
			starts: on(2, '17:00'),
			endTime: '20:00',
			area: 'Alfama',
			address: 'Calle de ejemplo 3',
			lat: 38.7122,
			lon: -9.1291,
			genres: ['folk'],
			needs: ['voice'],
			capacity: 5,
			approval: true,
			languages: ['en', 'es']
		},
		{
			who: ['Sam', 'Jo'],
			title: 'Electrónica con cables',
			description: 'Una mesa larga, un reloj común y dos horas sin parar.',
			starts: on(2, '22:00'),
			endTime: '01:00',
			area: 'Marvila',
			address: 'Nave de ejemplo 8',
			lat: 38.7391,
			lon: -9.1082,
			genres: ['electronic'],
			needs: ['synth', 'drumMachine'],
			capacity: 5,
			approval: true,
			equipment: ['pa'],
			languages: ['en'],
			cost: 'paid'
		},
		{
			title: 'Blues de la casa',
			description: 'Escenario abierto con guitarra y amplificador de la casa.',
			starts: on(3, '18:00'),
			recurrence: 'weekly',
			confirmedAt: now - 120 * DAY,
			area: 'Cais do Sodré',
			address: 'Bar del Muelle, calle de ejemplo 7',
			lat: 38.706,
			lon: -9.145,
			genres: ['blues'],
			equipment: ['guitarAmp', 'mics'],
			cost: 'drink'
		},
		{
			title: 'Sesión irlandesa',
			description:
				'En círculo y sin micrófonos. Se empieza despacio y se acelera a partir de las diez.',
			starts: on(5, '20:00'),
			recurrence: 'monthly',
			confirmedAt: now - 2 * DAY,
			area: 'Santos',
			address: 'Taberna del Puerto, calle de ejemplo 21',
			lat: 38.7075,
			lon: -9.1555,
			genres: ['folk'],
			needs: ['violin', 'flute'],
			cost: 'drink'
		}
	];
	const seat = db.prepare(
		`INSERT OR IGNORE INTO seat (occurrence_id, user_id, status, created_at) SELECT id, ?, 'approved', ? FROM occurrence WHERE jam_id = ?`
	);
	return jams.map(({ who, ...jam }) => {
		const id = createJam(
			db,
			{
				...jam,
				cityId: LISBON,
				kind: who ? 'user' : 'venue',
				organizerId: who && people.get(who[0])
			},
			now
		);
		for (const name of who ?? []) seat.run(people.get(name), now, id);
		return id;
	});
}
