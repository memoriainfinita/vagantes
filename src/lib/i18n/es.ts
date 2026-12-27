export const es = {
	tagline: 'Jams para músicos, en cualquier ciudad',
	nav: {
		label: 'Principal',
		skip: 'Ir al contenido',
		listing: 'Cartelera',
		map: 'Mapa',
		signIn: 'Entrar',
		account: 'Cuenta'
	},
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
	access: {
		title: 'Entrar',
		how: 'Te llegará un correo con un código y un enlace. No hay contraseña.',
		email: 'Correo',
		send: 'Enviar',
		inviteOnly: 'Para crear una cuenta hace falta una invitación de alguien que ya la tenga.',
		codeTitle: 'Mira tu correo',
		sentTo: (email: string) => `Hemos escrito a ${email}. Pon aquí el código que te ha llegado.`,
		code: 'Código de 6 cifras',
		confirm: 'Confirmar',
		wait: 'Puede tardar unos minutos, y a veces acaba en la carpeta de correo no deseado.',
		again: 'Enviar otro código',
		sentAgain: 'Enviado. El código anterior ya no vale.',
		enterAs: (email: string) => `Vas a entrar como ${email}.`,
		linkExpired: 'Este enlace ya no vale: dura 15 minutos y sirve una sola vez.',
		askAnother: 'Pedir otro',
		joinTitle: 'Crear cuenta',
		invited: 'Tienes una invitación.',
		invitedBy: (name: string) => `Te invita ${name}.`,
		inviteExpired:
			'Esta invitación ya no vale: dura 30 días y sirve una sola vez. Pide otra a quien te la dio.',
		alreadyIn: 'Ya has entrado con tu cuenta. Esta invitación sirve para otra persona.',
		name: 'Nombre, como quieras que te vean los demás',
		adult: 'Tengo 18 años o más',
		adultNote: 'No lo comprobamos, así que alguien puede haber mentido.',
		create: 'Crear cuenta',
		problems: {
			email: 'Escribe un correo completo, como nombre@ejemplo.org',
			name: 'Escribe un nombre de 40 letras como mucho',
			age: 'La cuenta es solo para mayores de 18 años',
			tooMany: 'Demasiados intentos seguidos. Prueba dentro de una hora.',
			mail: 'No se ha podido enviar el correo. Prueba dentro de un rato.',
			code: 'Ese código no vale. Revísalo o pide otro: tras cinco fallos deja de servir.',
			invite: 'Esta invitación ya no vale. Pide otra a quien te la dio.'
		}
	},
	account: {
		title: 'Tu cuenta',
		email: 'Correo',
		emailNow: (email: string) => `Entras con ${email}. Los demás no lo ven.`,
		newEmail: 'Correo nuevo',
		changeEmail: 'Cambiar',
		sameEmail: 'Ese es el correo que ya tienes',
		invites: 'Invitaciones',
		newUntil: (day: string, n: number) =>
			`Podrás invitar a ${n} personas a partir del ${day}, cuando tu cuenta tenga un mes. Es igual para todas las cuentas.`,
		noLimit: 'Puedes invitar sin límite. Cada enlace sirve para una persona.',
		left: (n: number) =>
			n === 0
				? 'No te quedan invitaciones.'
				: `Puedes invitar a ${n === 1 ? '1 persona' : `${n} personas`} más.`,
		inviteNote: 'Cada enlace sirve para una sola. Si lo anulas o caduca, lo recuperas.',
		invite: 'Crear invitación',
		until: (day: string) => `Vale hasta el ${day}`,
		cancel: 'Anular',
		sessions: 'Dónde has entrado',
		unknownDevice: 'Navegador desconocido',
		thisOne: 'Este navegador',
		used: (when: string) => `Último uso: ${when}`,
		leave: 'Salir',
		close: 'Cerrar',
		closeOf: (device: string) => `Cerrar ${device}`,
		closeOthers: 'Cerrar todas las demás'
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
