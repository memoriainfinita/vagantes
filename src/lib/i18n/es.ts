export const es = {
	tagline: 'Jams para músicos, en cualquier ciudad',
	nav: {
		label: 'Principal',
		skip: 'Ir al contenido',
		listing: 'Cartelera',
		map: 'Mapa',
		musicians: 'Músicos',
		mine: 'Mis jams',
		chats: 'Chats',
		signIn: 'Entrar',
		account: 'Cuenta'
	},
	cities: {
		found: (n: number) => (n === 1 ? '1 ciudad' : `${n} ciudades`),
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
			unconfirmed: 'Sin confirmar',
			cancelled: 'Cancelada'
		},
		back: 'Volver a la cartelera',
		cityTime: (city: string) => `hora de ${city}`,
		until: (time: string) => `hasta las ${time}`,
		cancelled: 'Esta fecha está cancelada',
		ended: 'Esta jam está cancelada',
		removed: 'Esta jam se ha retirado tras una denuncia',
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
			organizer: 'Organiza',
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
		onMap: 'Ver en el mapa',
		join: 'Unirme',
		ask: 'Pedir plaza',
		leave: 'Dejar la plaza',
		withdraw: 'Retirar la petición',
		noSeats: 'No quedan plazas. Guárdala y te avisaremos si queda una libre.',
		notApproved: 'Quien organiza no ha aprobado tu plaza.',
		save: 'Guardar',
		saved: 'Guardada',
		edit: 'Editar',
		confirm: 'Sigue existiendo',
		doubt: 'Ya no existe',
		requests: 'Piden plaza',
		approve: 'Aprobar',
		approveOf: (name: string) => `Aprobar a ${name}`,
		decline: 'Rechazar',
		declineOf: (name: string) => `Rechazar a ${name}`,
		remove: 'Quitar',
		removeOf: (name: string) => `Quitar a ${name}`,
		thisDate: (day: string) => `Solo el ${day}`,
		cancelDate: 'Cancelar esta fecha',
		restoreDate: 'Recuperar esta fecha',
		cancelJam: 'Cancelar la jam',
		cancelNote: 'Avisaremos a quienes van. Se puede recuperar hasta que pase la hora.',
		cancelSeriesNote:
			'Se cancelan todas las fechas y no habrá más. No se puede deshacer. Avisaremos a quienes van.',
		cancelYes: 'Sí, cancelar',
		similar: (n: number) =>
			n === 1 ? 'Hay otra jam en este sitio' : `Hay otras ${n} jams en este sitio`,
		mergeNote:
			'Si es la misma, únelas: la otra sale de la cartelera y su enlace lleva a esta. Se puede deshacer desde el historial.',
		merge: 'Es la misma',
		mergeWith: (title: string) => `Es la misma: ${title}`,
		said: {
			approved: 'Tienes plaza.',
			requested: 'Petición enviada. La respuesta saldrá aquí y en Mis jams.',
			full: 'No quedan plazas.',
			tooManyInvites: 'Has llegado al máximo de invitaciones por hoy.',
			closed: 'Ya no se puede.',
			left: 'Hecho: ya no estás en la lista.',
			saved: 'Guardada en Mis jams.',
			unsaved: 'Quitada de guardadas.',
			accepted: 'Aprobada: ya ve la dirección.',
			gone: 'Esa petición ya no está.',
			declined: 'Hecho: no tiene plaza.',
			cancelled: 'Cancelada.',
			restored: 'Recuperada.',
			confirmed: 'Confirmada. Gracias.',
			doubted: 'Aviso apuntado. Con tres, de cuentas de más de un mes, sale de la cartelera.',
			undone: 'Deshecho.',
			withdrawn: 'No se puede: ese local ha pedido no aparecer en Vagantes.',
			merged: 'Unidas.',
			shared: 'Hecho: ya puede verla.',
			unshared: 'Hecho: ya no puede verla.'
		}
	},
	mine: {
		title: 'Mis jams',
		parts: {
			organizer: 'Organizas',
			approved: 'Vas',
			requested: 'Has pedido plaza',
			invited: 'Te han invitado',
			saved: 'Guardadas'
		},
		waiting: (n: number) => (n === 1 ? '1 persona pide plaza' : `${n} personas piden plaza`),
		empty: 'Aquí salen las jams que organizas, a las que vas y las que guardas.'
	},
	history: {
		title: 'Historial de cambios',
		note: 'Deshacer deja la jam como estaba antes de ese cambio, también lo que vino después.',
		undo: 'Deshacer',
		undoOf: (what: string) => `Deshacer: ${what}`,
		nobody: 'Una cuenta borrada',
		created: 'Publicada',
		merged: 'Unida con otra',
		separated: 'Separada de otra',
		date: (day: string) => `Fecha del ${day}`,
		fields: {
			title: 'título',
			description: 'descripción',
			genres: 'géneros',
			needs: 'instrumentos',
			level: 'nivel',
			languages: 'idiomas',
			equipment: 'equipo',
			cost: 'precio',
			schedule: 'horario',
			area: 'zona',
			address: 'dirección',
			point: 'punto del mapa',
			capacity: 'plazas',
			approval: 'aprobación',
			visibility: 'quién la ve'
		}
	},
	form: {
		create: 'Crear jam',
		createFirst: 'Crear la primera',
		edit: 'Editar jam',
		correct: 'Corregir datos',
		correctNote:
			'Guardar también la confirma. Los cambios quedan en su historial y se pueden deshacer.',
		inCity: (city: string) => `En ${city} o alrededores.`,
		who: 'Quién la organiza',
		kinds: { user: 'La organizo yo', venue: 'Es de un bar o local' },
		venueNote: 'Cualquiera con cuenta podrá confirmarla y corregirla.',
		limits: (day: string, jams: number, venues: number) =>
			`Tu cuenta es nueva hasta el ${day}. Mientras tanto puedes tener ${jams} jams tuyas a la vez y publicar ${venues} de locales por semana. Es igual para todas las cuentas.`,
		withdrawn: 'Este local ha pedido no aparecer en Vagantes, así que no se puede publicar aquí.',
		limitReached:
			'Has llegado al límite de las cuentas nuevas. Podrás publicar otra cuando pase o canceles una tuya, o, si es de un local, cuando pase la semana.',
		what: 'Qué es',
		title: 'Título',
		untitled: 'Sin título',
		description: 'Descripción',
		genres: 'Géneros. El primero que marques da el color al cartel',
		needs: 'Instrumentos que faltan',
		equipment: 'Qué hay allí',
		when: 'Cuándo',
		whens: { date: 'En una fecha', now: 'Ahora mismo' },
		day: 'Día',
		firstDay: 'Primer día',
		time: 'Empieza',
		end: 'Termina',
		endOptional: 'Termina, si se sabe',
		improvised: 'Sale de la cartelera sola al terminar.',
		recurrence: 'Repetición',
		once: 'No se repite',
		recurrences: {
			weekly: 'Cada semana',
			biweekly: 'Cada dos semanas',
			monthly: 'Cada mes, el mismo día de la semana'
		},
		allDates:
			'Cambia todas las fechas que quedan. Si cambias el día o la repetición, se cancelan las que ya tenían gente.',
		where: 'Dónde',
		area: 'Barrio o zona, a la vista de cualquiera',
		someArea: 'Zona',
		address: 'Dirección',
		venueAddress: 'Nombre y dirección del local',
		point: 'Punto en el mapa, como latitud y longitud',
		pointMap: 'Mapa para marcar el punto',
		openMap: 'Marcar el punto en el mapa',
		mapHow: 'Mueve el mapa hasta dejar la marca en el sitio. También con las flechas.',
		mapFailed: 'No se ha podido cargar el mapa. Escribe las coordenadas aquí debajo.',
		seats: 'Plazas',
		capacity: 'En total, contigo',
		approval: 'Apruebo yo cada plaza',
		addressHidden: 'La dirección solo la ven las personas que apruebes. El resto ve la zona.',
		addressShown: 'Cualquiera puede unirse y ver la dirección, también sin cuenta.',
		addressToGuests: 'Las personas que elijas pueden unirse y ver la dirección.',
		visibility: 'Quién la ve',
		visibilities: { public: 'Cualquiera', list: 'Solo quienes yo elija' },
		guestsLater: 'Las eliges en la página de la jam, después de guardarla.',
		preview: 'Así queda el cartel',
		publish: 'Publicar',
		publishAnyway: 'Es otra: publicar',
		similar: 'Ya hay jams en este sitio. Si la tuya es una de estas, confírmala o corrígela allí.',
		save: 'Guardar cambios',
		discard: 'Descartar',
		changeDate: 'Cambiar esta fecha',
		onlyDate: (title: string, day: string) =>
			`${title}. Cambia solo la fecha del ${day}; las demás siguen igual.`,
		review: 'Falta algo. Revisa los campos marcados.',
		problems: {
			missing: 'Hace falta',
			genres: 'Elige al menos uno',
			date: 'No es válido',
			past: 'Ya ha pasado',
			farAhead: 'Como mucho, dentro de un año',
			needsEnd: 'Pon a qué hora termina',
			point: 'Márcalo en el mapa o escríbelo, como 38.71650, -9.13060',
			farAway: 'Está a más de 50 km de esta ciudad',
			capacity: 'Entre 2 y 40',
			taken: 'Ya va más gente. Quita a alguien antes o deja más plazas'
		}
	},
	chats: {
		title: 'Chats',
		none: 'Todavía no hay chats. Escribe a alguien desde su ficha, o únete a una jam para entrar en el suyo.',
		choose: 'Elige un chat',
		all: 'Todos los chats',
		with: (name: string) => `Chat con ${name}`,
		group: 'Chat de la jam',
		write: 'Escribir',
		you: 'Tú',
		message: 'Mensaje',
		messages: 'Mensajes',
		send: 'Enviar',
		older: 'Ver anteriores',
		mute: 'Silenciar',
		muted: 'Silenciado',
		leave: 'Salir del chat',
		unread: (n: number): string => (n === 1 ? ' mensaje nuevo' : ' mensajes nuevos'),
		unreadChats: (n: number): string =>
			n === 1 ? ' chat con mensajes nuevos' : ' chats con mensajes nuevos',
		first: 'Si no habéis tocado juntos, solo puedes enviar un mensaje hasta que responda.',
		privacy: 'Sin cifrado de extremo a extremo: quien administra este servidor podría leerlo.',
		refusals: {
			wait: 'Ya le has escrito. Podrás seguir cuando responda.',
			closed: 'No puedes escribir a esta persona.',
			tooMany:
				'Hoy ya has escrito a diez personas nuevas, el máximo para cualquiera. Prueba mañana.',
			empty: 'Escribe algo antes de enviar.',
			tooFast: 'Demasiados mensajes seguidos. Espera un minuto.'
		}
	},
	blocks: {
		title: 'Personas bloqueadas',
		none: 'No has bloqueado a nadie.',
		block: 'Bloquear',
		blockOf: (name: string) => `Bloquear a ${name}`,
		unblock: 'Desbloquear',
		unblockOf: (name: string) => `Desbloquear a ${name}`,
		blocked: 'Has bloqueado a esta persona.',
		note: 'No podrá escribirte, ver tu ficha ni entrar en tus jams, y sale de las próximas. Dejas de ver sus jams en la cartelera y sus mensajes en los grupos. Una jam pública tuya la sigue viendo cualquiera, también esa persona. No se le avisa.',
		jam: 'Has bloqueado a quien organiza esta jam. No sale en tu cartelera; la ves porque has abierto su enlace.'
	},
	report: {
		do: 'Denunciar',
		title: 'Denunciar',
		chatOf: (name: string) => `Chat de ${name}`,
		reason: 'Motivo',
		reasons: {
			harassment: 'Acoso',
			danger: 'Peligro en una jam',
			impersonation: 'Se hace pasar por otra persona',
			spam: 'Publicidad',
			illegal: 'Contenido ilegal',
			other: 'Otro',
			venue: 'Un local pide no aparecer'
		},
		text: 'Qué ha pasado',
		messages: 'Mensajes que se adjuntan',
		messagesNote: 'Solo se envían los que marques.',
		messagesOfOne: 'Marca los que quieras enviar, todos de la misma persona. Solo se envían esos.',
		block: 'Bloquear también',
		email: 'Tu correo, si quieres que te avisemos de la decisión',
		what: 'La revisa una persona, que te explicará la decisión. Podrás recurrirla, y el recurso lo revisa otra persona. A quien denuncias no se le dice quién ha sido.',
		trueNote:
			'Al enviarla confirmas que, hasta donde sabes, lo que cuentas es cierto y está completo.',
		send: 'Enviar denuncia',
		venueLink: '¿Es tu local y no quieres que aparezca?',
		venueTitle: 'Pedir que un local no aparezca',
		venueNote:
			'Lo revisa una persona. Si es así, se retiran todas las jams de este local y no se podrán volver a publicar.',
		venueText: 'Qué relación tienes con el local, y cómo podemos comprobarlo',
		venueEmail: 'Correo del local',
		venueSend: 'Enviar petición',
		problems: {
			reason: 'Elige un motivo',
			text: 'Cuenta qué ha pasado',
			email: 'Escribe un correo válido',
			messages: 'Marca al menos un mensaje, y todos de la misma persona',
			tooMany: 'Demasiadas denuncias seguidas. Prueba dentro de una hora.'
		},
		list: 'Denuncias',
		one: 'Tu denuncia',
		sent: 'Enviada. Aquí verás la decisión.',
		byMail: 'Te escribiremos cuando se decida. También puedes volver a esta página con su enlace.',
		keepLink: 'Guarda el enlace de esta página: es la única forma de ver la decisión.',
		aboutYou: 'Sobre ti',
		byYou: 'Enviadas por ti',
		nothing: 'No has enviado ninguna denuncia.',
		gone: 'Ya no existe',
		decision: 'Decisión',
		second: 'Decisión del recurso',
		done: {
			none: 'sin medidas',
			warn: 'advertencia',
			remove: 'jam retirada',
			suspend: 'cuenta suspendida',
			withdraw: 'local retirado'
		},
		states: {
			open: 'Pendiente de revisar',
			appealed: 'La otra parte ha recurrido. Lo revisará otra persona.',
			appealedByYou: 'Has recurrido. Lo revisará otra persona.',
			closed: 'Decidida tras el recurso. Es la última revisión.'
		},
		appeal: 'Recurrir',
		appealText: 'Por qué no estás de acuerdo',
		appealEmpty: 'Cuenta por qué',
		appealNote: 'Lo revisa una persona distinta de quien decidió. Solo hay un recurso.',
		appealSend: 'Enviar recurso',
		suspended: 'Tu cuenta está suspendida',
		suspendedNote:
			'No puedes publicar, unirte a jams ni escribir. Abajo tienes el motivo y puedes recurrir. También puedes descargar tus datos o borrar la cuenta.'
	},
	admin: {
		title: 'Atender denuncias',
		open: 'Ver denuncias',
		waiting: (n: number) =>
			n === 0
				? 'No tienes ninguna pendiente.'
				: n === 1
					? 'Tienes 1 pendiente.'
					: `Tienes ${n} pendientes.`,
		none: 'No hay denuncias.',
		back: 'Todas las denuncias',
		groups: { yours: 'Pendientes', others: 'Para otra persona', done: 'Decididas' },
		othersNote:
			'Tiene que decidir otra persona que administre: te implica, o es un recurso contra tu decisión.',
		appealed: 'Recurrida',
		from: 'Denuncia',
		anonymous: 'Sin cuenta ni correo',
		about: 'Sobre',
		jam: 'Jam',
		messages: 'Mensajes adjuntos',
		appealFrom: {
			reporter: 'Recurso de quien denuncia',
			reported: 'Recurso de la persona denunciada'
		},
		replaces:
			'Tu decisión sustituye a la anterior y deshace su medida. Una suspensión anulada no recupera las jams que se cancelaron.',
		actions: {
			none: { name: 'Sin medidas.', note: 'No se avisa a la persona denunciada.' },
			warn: { name: 'Advertencia.', note: 'Recibe tu explicación. Nada más cambia.' },
			remove: { name: 'Retirar la jam.', note: 'Deja de verse, salvo para quienes iban.' },
			suspend: {
				name: 'Suspender la cuenta.',
				note: 'No puede publicar, unirse ni escribir. Se cancelan sus próximas jams.'
			},
			withdraw: {
				name: 'Retirar el local.',
				note: 'Se quitan todas sus jams y no se pueden volver a publicar en ese sitio.'
			}
		},
		explanation: 'Explicación',
		explanationNote:
			'La leen quien denuncia y la persona denunciada. No digas quién denunció ni copies lo que contó.',
		rule: 'Norma que no se ha cumplido',
		noRule: 'Ninguna',
		ruleNote:
			'Hace falta para advertir, retirar una jam o suspender. Si es algo ilegal, di en la explicación qué ley y por qué.',
		incomplete: 'Elige una decisión, la norma si hay una medida, y explícala',
		late: 'Esta denuncia ya está decidida',
		decide: 'Decidir'
	},
	notices: {
		done: {
			followed: 'Hecho: ya la sigues.',
			unfollowed: 'Hecho: ya no la sigues.'
		},
		title: 'Avisos',
		summary: 'Qué te contamos fuera de la app, dónde, y las ciudades que sigues.',
		choose: 'Elegir avisos',
		here: 'Dónde llegan',
		byMail: (email: string) =>
			`A los dispositivos en los que los actives. Si no hay ninguno, por correo a ${email}.`,
		on: 'Activados en este dispositivo.',
		off: 'Sin activar en este dispositivo.',
		turnOn: 'Activar aquí',
		turnOff: 'Desactivar aquí',
		denied:
			'Este navegador los tiene bloqueados para Vagantes. Se cambia en los permisos de la página.',
		home: 'En iPhone y iPad, añade antes Vagantes a la pantalla de inicio desde Compartir, y ábrela desde ahí.',
		unsupported: 'Este navegador no puede recibirlos.',
		failed: 'No se han podido cambiar. Prueba otra vez.',
		noScript: 'Para activarlos aquí hace falta JavaScript.',
		follow: 'Ciudades que sigues',
		followNote: 'Te contamos las jams nuevas a 25 km o menos, dos veces al día como mucho.',
		followIt: 'Seguir',
		following: 'Siguiendo',
		unfollow: 'Dejar de seguir',
		unfollowOf: (city: string) => `Dejar de seguir ${city}`,
		followed: 'Te contaremos las jams nuevas de aquí.',
		tooMany: 'Ya sigues veinte ciudades, el máximo.',
		which: 'De qué te avisamos',
		genres: 'Géneros de las jams nuevas (ninguno son todos)',
		kinds: {
			reminder: {
				name: 'Recordatorios.',
				note: 'Un día y dos horas antes de una jam a la que vas.'
			},
			change: { name: 'Cambios.', note: 'Se cancela, o cambia de hora, de sitio o de precio.' },
			seat: {
				name: 'Plazas.',
				note: 'La respuesta a tu petición, y quién entra y sale de tus jams.'
			},
			free: { name: 'Plazas libres.', note: 'En una jam completa que guardaste.' },
			invite: { name: 'Invitaciones.', note: 'Alguien te enseña una jam privada.' },
			jams: { name: 'Jams nuevas.', note: 'En las ciudades que sigues.' },
			chat: { name: 'Mensajes.', note: 'Agrupados por chat. Los silenciados no avisan.' }
		},
		welcome: 'Los avisos llegan a este dispositivo.',
		today: 'hoy',
		tomorrow: 'mañana',
		at: (day: string, time: string) => `${day} a las ${time}`,
		andMore: (n: number) => ` (y ${n} más)`,
		cancelled: (days: string) => `Cancelada: ${days}`,
		restored: (days: string) => `Vuelve a celebrarse: ${days}`,
		moved: (when: string) => `Nueva hora: ${when}`,
		place: (place: string) => `Nuevo sitio: ${place}`,
		cost: (cost: string) => `Nuevo precio: ${cost}`,
		approved: (when: string) => `Tienes plaza. ${when}`,
		declined: (day: string) => `No hay plaza para ti: ${day}`,
		dropped: (day: string) => `Ya no tienes plaza desde el ${day}`,
		requested: (who: string, day: string) => `${who} pide plaza: ${day}`,
		joined: (who: string, day: string) => `${who} se apunta: ${day}`,
		left: (who: string, day: string) => `${who} deja su plaza: ${day}`,
		free: (when: string) => `Hay una plaza libre. ${when}`,
		invited: (who: string, when: string) => `${who} te invita. ${when}`,
		newJams: (n: number, cities: string): string =>
			n === 1 ? `Jam nueva en ${cities}` : `${n} jams nuevas en ${cities}`,
		messages: (n: number) => `${n} mensajes nuevos`,
		message: (who: string) => `${who} ha escrito`,
		mailChat: (name: string) => `Mensajes nuevos en Vagantes: ${name}`,
		mailSubject: (title: string) => `Aviso de Vagantes: ${title}`,
		mailWhy: 'Para elegir qué avisos recibes, o recibirlos en un dispositivo en vez de por correo:'
	},
	offline: {
		title: 'Sin conexión',
		saved: (when: string) => `Estas son las jams a las que vas, como estaban el ${when}.`,
		none: 'Cuando vayas a una jam, su dirección y su hora se podrán ver aquí sin conexión.',
		again: 'Probar otra vez'
	},
	install: {
		description: 'Jams para músicos, en cualquier ciudad.',
		title: 'Instalar',
		note: 'Se abre como una app más, y muestra las jams a las que vas aunque no haya conexión.',
		byHand:
			'Desde Compartir, elige «Añadir a pantalla de inicio». Hace falta para recibir avisos, y muestra las jams a las que vas aunque no haya conexión.',
		do: 'Instalar Vagantes'
	},
	guests: {
		title: 'Quién puede verla',
		only: 'Solo las personas invitadas',
		none: 'Todavía no has elegido a nadie.',
		search: 'Buscar por nombre',
		nobody: (q: string) =>
			`No aparece nadie que se llame «${q}». Solo salen quienes tienen instrumentos en su perfil o han tocado contigo.`,
		add: 'Invitar',
		addOf: (name: string) => `Invitar a ${name}`,
		forget: 'No me interesa'
	},
	musicians: {
		title: (city: string) => `Músicos en ${city}`,
		back: 'Volver a músicos',
		instrument: 'Instrumento',
		show: 'Mostrar',
		passing: 'Con fechas anunciadas',
		results: (n: number) => (n === 1 ? '1 músico' : `${n} músicos`),
		empty: (city: string) => `Nadie así en ${city} ahora mismo.`,
		level: (level: string) => `Nivel ${level.toLowerCase()}`,
		from: (city: string) => `De ${city}`,
		away: (km: number) => (km < 1 ? 'En la ciudad' : `A unos ${km} km`),
		trip: (city: string, dates: string) => `En ${city}, ${dates}.`,
		noProfile: 'No ha escrito su perfil.',
		goesTo: 'Va a'
	},
	profile: {
		done: {
			added: 'Fechas añadidas.',
			removed: 'Fechas quitadas.'
		},
		title: 'Perfil',
		edit: 'Editar perfil',
		see: 'Ver cómo queda',
		listed: 'Sales en la lista de músicos de tu ciudad y de las que visites.',
		unlisted: 'No sales en la lista de músicos: para salir, pon un instrumento y una ciudad.',
		shown: 'Cómo te ven',
		who: 'Solo lo ve quien tiene cuenta. Para no salir en la lista de músicos, deja los instrumentos sin marcar.',
		name: 'Nombre',
		instruments: 'Instrumentos. El primero que marques va delante',
		noInstrument: 'Instrumento',
		noLevel: 'Sin decir',
		city: 'Ciudad',
		which: '¿Cuál de ellas?',
		bio: 'Sobre ti',
		links: 'Enlaces',
		linksLabel: 'Enlaces, uno por línea',
		saved: 'Guardado.',
		preview: 'Así te ven',
		trips: 'Dónde y cuándo quieres tocar',
		tripsNote:
			'De viaje o en tu propia ciudad. Durante esas fechas, y antes, sales entre los músicos de allí. Se borra al pasar.',
		first: 'Desde',
		last: 'Hasta',
		note: 'Qué buscas',
		addTrip: 'Añadir fechas',
		problems: {
			name: 'Escribe un nombre de 40 letras como mucho',
			city: 'No encontramos esa ciudad',
			which: 'Hay varias con ese nombre. Elige una aquí debajo',
			links: 'Cinco como mucho, y cada uno una dirección web, como ejemplo.org/yo',
			date: 'No es válido',
			past: 'Ya ha pasado',
			order: 'Tiene que ser después del primer día',
			farAhead: 'Como mucho, dentro de un año'
		}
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
		before: 'Antes de crearla, puedes leer:',
		create: 'Crear cuenta',
		problems: {
			email: 'Escribe un correo completo, como nombre@ejemplo.org',
			name: 'Escribe un nombre de 40 letras como mucho',
			age: 'La cuenta es solo para mayores de 18 años',
			tooMany: 'Demasiados intentos seguidos. Prueba dentro de una hora.',
			mail: 'No se ha podido enviar el correo. Prueba dentro de un rato.',
			code: 'Ese código no vale. Revísalo o pide otro: tras cinco fallos deja de servir.',
			invite: 'Esta invitación ya no vale. Pide otra a quien te la dio.',
			closed:
				'Todavía no se pueden crear cuentas aquí: falta decir quién administra esta instancia.'
		}
	},
	account: {
		done: {
			invited: 'Invitación creada.',
			withdrawn: 'Invitación anulada.',
			closed: 'Hecho: sesión cerrada.',
			othersClosed: 'Hecho: las demás sesiones están cerradas.',
			unblocked: 'Hecho: ya no está en esta lista.'
		},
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
		newAccount: 'Cuenta nueva',
		newVenues:
			'Tampoco cuentan todavía tus avisos de que una jam de un local ya no existe, y no puedes unir dos repetidas.',
		sessions: 'Dónde has entrado',
		unknownDevice: 'Navegador desconocido',
		thisOne: 'Este navegador',
		used: (when: string) => `Último uso: ${when}`,
		leave: 'Salir',
		close: 'Cerrar',
		closeOf: (device: string) => `Cerrar ${device}`,
		closeOthers: 'Cerrar todas las demás',
		data: 'Tus datos',
		dataNote: 'Puedes llevarte todo lo que hay guardado sobre ti, o borrarlo.',
		export: 'Descargar mis datos',
		erase: 'Borrar la cuenta',
		eraseNotes: [
			'Se borra ahora mismo y no se puede deshacer: tu perfil, tus fechas, tus plazas y lo que tienes guardado.',
			'Tus jams se borran. Si alguien iba a alguna, la verá cancelada, sin descripción ni dirección, hasta que pase la fecha.',
			'Tus chats y mensajes se borran también para los demás. Una denuncia sobre ti sin resolver se conserva hasta que se decida.',
			'Lo que corregiste en jams de locales se queda, sin tu nombre.',
			'Las copias de seguridad, cifradas, se conservan dos semanas. Si hay que usar una, tu cuenta se vuelve a borrar.'
		],
		eraseConfirm: (email: string) => `Para confirmarlo, escribe tu correo: ${email}`,
		eraseWrong: 'No es el correo de esta cuenta',
		eraseYes: 'Borrar para siempre'
	},
	settings: {
		theme: 'Aspecto',
		themes: { system: 'Como el sistema', light: 'Claro', dark: 'Oscuro' },
		language: 'Idioma',
		save: 'Aplicar'
	},
	footer: {
		privacy: 'Privacidad y contacto',
		source: 'Código fuente',
		cities: 'Ciudades de GeoNames, CC BY 4.0'
	},
	rules: {
		title: 'Normas',
		intro: 'Valen para las jams, los perfiles y los chats de esta instancia.',
		list: {
			respect: {
				name: 'Respeto',
				text: 'No acoses, amenaces, insultes ni discrimines a nadie.'
			},
			danger: {
				name: 'Seguridad',
				text: 'No pongas en peligro a quien va a una jam, ni la uses para atraer a alguien con engaño.'
			},
			honest: {
				name: 'Sin engaños',
				text: 'No te hagas pasar por otra persona ni publiques jams que no existen.'
			},
			spam: {
				name: 'Sin publicidad',
				text: 'No uses las jams ni los mensajes para vender o anunciar otra cosa.'
			},
			private: {
				name: 'Datos de otras personas',
				text: 'No publiques la dirección, el teléfono ni otros datos de alguien sin su permiso.'
			},
			adult: { name: 'Mayores de edad', text: 'La cuenta es solo para mayores de 18 años.' },
			law: { name: 'Nada ilegal', text: 'No publiques ni organices nada que la ley prohíba.' }
		},
		decide: 'Qué pasa cuando alguien denuncia',
		how: [
			'Cualquiera puede denunciar una jam, también sin cuenta. A una persona o un mensaje, desde su ficha o el chat.',
			'Lo revisa siempre una persona. Ningún programa decide ni retira nada por su cuenta.',
			'Puede no tomar medidas, advertir, retirar la jam o suspender la cuenta. Una suspensión no tiene fecha de fin: dura hasta que otra decisión la anule.',
			'Quien denuncia y la persona afectada reciben la decisión con su explicación. Si hay una medida, dice qué norma no se ha cumplido.',
			'Cada parte puede recurrir desde la página de la denuncia. Solo hay un recurso, y lo revisa otra persona.',
			'Recurrir aquí no quita el derecho de acudir a los tribunales.',
			'Si algo apunta a un delito contra la vida o la seguridad de alguien, se avisa a las autoridades.'
		],
		limits: 'Límites de las cuentas nuevas',
		limitsText: (days: number, jams: number, venues: number) =>
			`Durante los primeros ${days} días: ${jams} jams propias activas a la vez y ${venues} de locales por semana. Son iguales para todos.`,
		venue: '¿Es tu local?',
		venueText: 'Puedes pedir que no aparezca, sin cuenta, desde la ficha de cualquiera de sus jams.'
	},
	privacy: {
		title: 'Privacidad y contacto',
		who: 'Quién la administra',
		whoText: (name: string) =>
			`${name} administra esta instancia de Vagantes y responde de los datos que guarda.`,
		contact: 'Escribe a',
		contactLangs: (list: string) => `Puedes escribir en ${list}.`,
		nobody:
			'Falta decir quién administra esta instancia. Hasta entonces no se pueden crear cuentas.',
		independent: 'Vagantes es un programa libre. Cada instancia es independiente de las demás.',
		kept: 'Qué se guarda y hasta cuándo',
		keptList: [
			['Tu cuenta', 'Correo, nombre, idioma y quién te invitó. Hasta que la borres.'],
			[
				'Tu perfil',
				'Lo que escribas: instrumentos, géneros, idiomas, nivel, ciudad, presentación y enlaces. Las fechas de viaje se borran al pasar.'
			],
			[
				'Tus jams',
				'Las que publicas, a las que vas y las que guardas. Hasta que borres la cuenta. Lo que corriges en jams de locales se queda después, sin tu nombre.'
			],
			[
				'Chats',
				'El de una jam se borra 30 días después de la última fecha. El de dos personas, cuando una de ellas borra su cuenta.'
			],
			['Denuncias', 'Seis meses después de la última decisión.'],
			[
				'Locales que piden no aparecer',
				'Su dirección se queda, para que no se vuelvan a publicar.'
			],
			[
				'Sesiones',
				'El navegador, el sistema y el último uso. Se borran a los 90 días sin usarlas o al salir.'
			],
			[
				'Tu dirección de red (IP)',
				'No se guarda en la base de datos. La app la usa en memoria, como mucho una hora, para limitar los abusos.'
			]
		],
		copies: 'Las copias de seguridad van cifradas y se borran a las dos semanas.',
		seen: 'Qué ven los demás',
		seenList: [
			'Sin cuenta: las jams públicas y cuántas personas van. Ni nombres ni perfiles.',
			'Con cuenta: tu perfil, tus viajes y las jams públicas a las que vas. De dónde estás, solo la ciudad.',
			'La dirección exacta de una jam que exige aprobación, solo quien ha sido aprobado.',
			'Los chats no van cifrados de extremo a extremo: quien administra la instancia podría leerlos.'
		],
		others: 'Por dónde más pasan',
		hostText: (name: string) => `El servidor: ${name}.`,
		mailText: (name: string) => `El correo: ${name}. Recibe tu dirección y lo que te escribimos.`,
		mailOther: 'El correo lo lleva otra empresa, que recibe tu dirección y lo que te escribimos.',
		mapText: (hosts: string) =>
			`El mapa: tu navegador lo pide a ${hosts}, que recibe tu IP y la zona que miras. Solo cuando se abre un mapa.`,
		pushText:
			'Los avisos en tus dispositivos: pasan cifrados por la empresa de tu navegador (Apple, Google, Microsoft o Mozilla), que puede estar fuera de la Unión Europea. Solo si los activas.',
		noSale: 'No hay publicidad, estadísticas ni seguimiento, y los datos no se venden ni se ceden.',
		why: 'Para qué se usan',
		whyList: [
			'Para lo que pides al crear la cuenta: publicar, apuntarte, hablar y recibir avisos. Sin un correo no se puede tener cuenta; lo demás es voluntario.',
			'Para atender denuncias, limitar abusos y tener copias de seguridad, por el interés legítimo de que la app sea segura.'
		],
		cookies: 'Cookies',
		cookiesText:
			'Solo las necesarias: tu sesión, el código que esperas, y la ciudad, la vista, el aspecto y el idioma que eliges. Si tienes cuenta, tu navegador guarda también tus próximas jams para verlas sin conexión.',
		rights: 'Tus derechos',
		rightsList: [
			'Ver y llevarte tus datos, corregirlos y borrar la cuenta: lo haces tú desde Cuenta, en el momento.',
			'Pedir que se limite su uso u oponerte a él: escribe a quien administra la instancia.'
		],
		complain: 'Reclamar ante la autoridad de protección de datos de tu país'
	},
	errors: { 404: 'Esta página no existe', other: 'Algo ha fallado', home: 'Ir a la cartelera' }
};
export type Messages = typeof es;
