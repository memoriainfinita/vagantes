export const es = {
	tagline: 'Jams para músicos, en cualquier ciudad',
	nav: { label: 'Principal', skip: 'Ir al contenido', listing: 'Cartelera', map: 'Mapa' },
	cities: {
		title: '¿Dónde quieres tocar?',
		label: 'Ciudad',
		search: 'Buscar',
		none: (q: string) => `Ninguna ciudad se llama «${q}».`,
		tooShort: 'Escribe al menos dos letras.',
		change: 'Otra ciudad'
	},
	near: {
		use: 'Medir desde aquí',
		stop: 'Medir desde el centro',
		failed: 'No se ha podido saber tu posición',
		far: 'Estás demasiado lejos de esta ciudad'
	},
	filters: {
		title: 'Filtros',
		count: (n: number) => `Filtros (${n})`,
		apply: 'Aplicar',
		clear: 'Quitar filtros',
		when: 'Cuándo',
		whens: {
			today: 'Hoy',
			weekend: 'Fin de semana',
			week: 'Próximos 7 días',
			month: 'Próximos 30 días'
		},
		distance: 'Distancia',
		upTo: (km: number) => `Hasta ${km} km`,
		genre: 'Género',
		need: 'Buscan',
		level: 'Nivel',
		all: 'Todos',
		any: 'Cualquiera'
	},
	order: { label: 'Orden', date: 'Por fecha', near: 'Por cercanía' },
	view: { label: 'Vista', posters: 'Carteles', lines: 'Líneas' },
	list: {
		results: (n: number) => (n === 1 ? '1 jam' : `${n} jams`),
		empty: (city: string) => `No hay jams así en ${city}.`,
		previous: 'Anteriores',
		next: 'Siguientes',
		pages: 'Páginas'
	},
	jam: {
		today: 'Hoy',
		now: 'Ahora',
		nowUntil: (time: string) => `Ahora, hasta las ${time}`,
		needs: (list: string) => `Se busca ${list}`,
		place: (area: string, km: number) =>
			`${area}, ${km < 1 ? 'a menos de 1 km' : `a unos ${km} km`}`,
		noLimit: 'Sin límite de plazas',
		seat: 'plaza',
		seats: (free: number, total: number) =>
			free <= 0
				? `Las ${total} plazas están ocupadas`
				: `${free === 1 ? 'Queda 1 plaza' : `Quedan ${free} plazas`} de ${total}`,
		status: {
			open: 'Abierta',
			nearlyFull: 'Casi llena',
			full: 'Completa',
			unconfirmed: 'Sin confirmar'
		},
		back: 'Volver a la cartelera',
		cityTime: (city: string) => `hora de ${city}`,
		until: (time: string) => `hasta las ${time}`,
		cancelled: 'Esta fecha está cancelada',
		past: 'Esta fecha ya ha pasado',
		hidden: 'No sale en la cartelera: hace tiempo que nadie la confirma',
		fields: {
			genres: 'Géneros',
			needs: 'Se busca',
			level: 'Nivel',
			place: 'Lugar',
			equipment: 'Hay',
			languages: 'Idiomas',
			cost: 'Precio',
			confirmed: 'Confirmada',
			going: 'Van',
			status: 'Estado',
			dates: 'Más fechas'
		},
		addressHidden: (area: string) =>
			`${area}, zona aproximada. La dirección se ve al tener la plaza aprobada`,
		doubts: 'Hay un aviso de que ya no existe',
		people: (n: number) => (n === 1 ? '1 persona' : `${n} personas`),
		copy: 'Copiar enlace',
		copied: 'Enlace copiado',
		copyFailed: 'No se ha podido copiar',
		onMap: 'Ver en el mapa'
	},
	map: {
		title: (city: string) => `Mapa de ${city}`,
		region: 'Mapa de jams',
		loading: 'Cargando el mapa…',
		failed: 'No se ha podido cargar el mapa. Las jams están en la lista.',
		noScript: 'El mapa necesita JavaScript. Las jams están en la lista.',
		approximate: 'zona aproximada',
		zoomIn: 'Acercar',
		zoomOut: 'Alejar'
	},
	genres: {
		jazz: 'Jazz',
		blues: 'Blues',
		funk: 'Funk',
		rock: 'Rock',
		folk: 'Folk',
		flamenco: 'Flamenco',
		son: 'Son',
		bossa: 'Bossa',
		electronic: 'Electrónica',
		classical: 'Clásica',
		other: 'Otro'
	},
	instruments: {
		voice: 'Voz',
		guitar: 'Guitarra',
		bass: 'Bajo',
		doubleBass: 'Contrabajo',
		drums: 'Batería',
		percussion: 'Percusión',
		piano: 'Piano',
		keyboard: 'Teclado',
		synth: 'Sintetizador',
		drumMachine: 'Caja de ritmos',
		violin: 'Violín',
		flute: 'Flauta',
		sax: 'Saxo',
		trumpet: 'Trompeta',
		other: 'Otro'
	},
	levels: {
		all: 'Todos los niveles',
		beginner: 'Inicial',
		intermediate: 'Medio',
		advanced: 'Alto'
	},
	equipment: {
		drums: 'Batería',
		piano: 'Piano',
		keyboard: 'Teclado',
		guitarAmp: 'Ampli de guitarra',
		bassAmp: 'Ampli de bajo',
		pa: 'Equipo de voces',
		mics: 'Micrófonos'
	},
	costs: { free: 'Gratis', drink: 'Consumición', paid: 'De pago' },
	recurrences: {
		weekly: (weekday: string) => `Cada ${weekday}`,
		biweekly: (weekday: string) => `Un ${weekday} de cada dos`,
		monthly: (weekday: string, week: number) =>
			`${['Primer', 'Segundo', 'Tercer', 'Cuarto', 'Último'][week - 1]} ${weekday} del mes`
	},
	settings: {
		theme: 'Aspecto',
		themes: { system: 'Como el sistema', light: 'Claro', dark: 'Oscuro' },
		language: 'Idioma',
		save: 'Aplicar'
	},
	footer: { source: 'Código fuente', cities: 'Ciudades de GeoNames, CC BY 4.0' },
	errors: { 404: 'Esta página no existe', other: 'Algo ha fallado', home: 'Ir a la cartelera' }
};
export type Messages = typeof es;
