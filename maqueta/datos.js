// Jams, locales y personas inventados.
const HOY = '2027-01-14';
const JAMS = [
  { id: 1, titulo: 'Trío busca batería', dia: '2027-01-14', hora: '17:30', fin: '20:00', ahora: true, origen: 'usuario', quien: 'Inês', zona: 'Graça', km: 1, generos: ['Funk'], busca: ['Batería'], nivel: 'Todos', plazas: 4, dentro: ['Inês', 'Teo', 'Marta'], aprobar: false, lugar: 'Local de ensayo, portal 14', texto: 'Tenemos el local hasta las ocho y nos falta quien lleve el ritmo. Hay batería montada: trae baquetas.', pos: [-9.1306, 38.7165] },
  { id: 2, titulo: 'Jazz en el Sótano', dia: '2027-01-14', hora: '21:00', repite: 'Todos los jueves', origen: 'local', zona: 'Baixa', km: 1, generos: ['Jazz'], busca: [], nivel: 'Todos', confirmada: 'hace 3 semanas', lugar: 'El Sótano, calle de ejemplo 12', texto: 'La casa pone trío de base y abre el escenario a las diez. Hay piano y batería. Apúntate en la barra.', pos: [-9.1385, 38.7105] },
  { id: 3, titulo: 'Bossa y lo que salga', dia: '2027-01-15', hora: '19:30', origen: 'usuario', quien: 'Caetana', zona: 'Campo de Ourique', km: 3, generos: ['Bossa', 'Jazz'], busca: ['Contrabajo', 'Percusión'], nivel: 'Medio', plazas: 6, dentro: ['Caetana', 'Rui', 'Olga'], aprobar: true, lugar: 'Calle de ejemplo 40, 2.º izquierda', texto: 'En mi casa, sin amplificar. Empezamos por los clásicos y luego cada uno propone un tema.', pos: [-9.166, 38.717] },
  { id: 4, titulo: 'Folk de cocina', dia: '2027-01-16', hora: '17:00', origen: 'usuario', quien: 'Bram', zona: 'Alfama', km: 2, generos: ['Folk'], busca: ['Voz'], nivel: 'Todos', plazas: 5, dentro: ['Bram', 'Lucía', 'Nuno', 'Aiko', 'Pau'], aprobar: true, lugar: 'Calle de ejemplo 3', texto: 'Canciones de cada país alrededor de la mesa. Quien viene trae una.', pos: [-9.129, 38.712] },
  { id: 5, titulo: 'Electrónica con cables', dia: '2027-01-16', hora: '22:00', origen: 'usuario', quien: 'Sam', zona: 'Marvila', km: 5, generos: ['Electrónica'], busca: ['Sintetizador', 'Caja de ritmos'], nivel: 'Todos', plazas: 5, dentro: ['Sam', 'Jo'], aprobar: true, lugar: 'Nave de ejemplo 8', texto: 'Una mesa larga, un reloj común y dos horas sin parar. Hay mezclador de doce canales.', pos: [-9.108, 38.739] },
  { id: 6, titulo: 'Blues del domingo', dia: '2027-01-17', hora: '18:00', repite: 'Todos los domingos', origen: 'local', zona: 'Cais do Sodré', km: 2, generos: ['Blues'], busca: [], nivel: 'Todos', confirmada: 'hace 4 meses', dudosa: true, lugar: 'Bar del Muelle, calle de ejemplo 7', texto: 'Escenario abierto con guitarra y amplificador de la casa.', pos: [-9.145, 38.706] },
  { id: 7, titulo: 'Sesión irlandesa', dia: '2027-01-20', hora: '20:00', repite: 'Todos los miércoles', origen: 'local', zona: 'Santos', km: 3, generos: ['Folk'], busca: ['Violín', 'Flauta'], nivel: 'Todos', confirmada: 'hace 2 días', lugar: 'Taberna del Puerto, calle de ejemplo 21', texto: 'En círculo y sin micrófonos. Se empieza despacio y se acelera a partir de las diez.', pos: [-9.1555, 38.7075] },
  { id: 8, titulo: 'Son y descarga', dia: '2027-01-18', hora: '19:00', origen: 'usuario', quien: 'Teo', zona: 'Arroios', km: 2, generos: ['Son', 'Jazz'], busca: ['Trompeta', 'Voz'], nivel: 'Medio', plazas: 7, dentro: ['Teo', 'Rui', 'Lucía'], aprobar: true, lugar: 'Sala de ejemplo, portal 5', texto: 'Tres sones para calentar y después descarga abierta. Hay congas y piano.', pos: [-9.135, 38.728] },
];

const GENEROS = ['Jazz', 'Blues', 'Funk', 'Rock', 'Folk', 'Flamenco', 'Son', 'Bossa', 'Electrónica', 'Clásica', 'Otro'];
const INSTRUMENTOS = ['Voz', 'Guitarra', 'Bajo', 'Contrabajo', 'Batería', 'Percusión', 'Piano', 'Teclado', 'Sintetizador', 'Caja de ritmos', 'Violín', 'Flauta', 'Saxo', 'Trompeta', 'Otro'];
const NIVELES = ['Inicial', 'Medio', 'Alto'];

const MUSICOS = [
  { id: 'olga', nombre: 'Olga', instrumentos: ['Contrabajo', 'Bajo'], nivel: 'Alto', generos: ['Jazz', 'Bossa'], km: 2, ciudad: 'Lisboa', bio: 'Contrabajo de jazz. Leo cifrado y me gusta tocar bajito.', enlaces: ['ejemplo.org/olga'] },
  { id: 'aiko', nombre: 'Aiko', instrumentos: ['Violín'], nivel: 'Medio', generos: ['Folk'], km: 1, ciudad: 'Osaka', bio: 'Violín de conservatorio aprendiendo a tocar sin partitura.', enlaces: [], dispo: { ciudad: 'Lisboa', desde: '2027-01-12', hasta: '2027-01-20', texto: 'Busco sesiones de folk por las tardes' } },
  { id: 'teo', nombre: 'Teo', instrumentos: ['Piano', 'Percusión'], nivel: 'Alto', generos: ['Son', 'Funk'], km: 2, ciudad: 'Lisboa', bio: 'Organizo descargas en Arroios.', enlaces: ['ejemplo.org/teo'] },
  { id: 'sam', nombre: 'Sam', instrumentos: ['Sintetizador', 'Caja de ritmos'], nivel: 'Medio', generos: ['Electrónica'], km: 5, ciudad: 'Lisboa', bio: 'Máquinas sin ordenador.', enlaces: [] },
  { id: 'lucia', nombre: 'Lucía', instrumentos: ['Voz', 'Guitarra'], nivel: 'Medio', generos: ['Folk', 'Flamenco'], km: 3, ciudad: 'Cádiz', bio: 'Canto y me acompaño. Repertorio propio y tradicional.', enlaces: ['ejemplo.org/lucia'], dispo: { ciudad: 'Lisboa', desde: '2027-01-14', hasta: '2027-01-24', texto: 'Me apunto a lo que haya' } },
  { id: 'rui', nombre: 'Rui', instrumentos: ['Trompeta'], nivel: 'Alto', generos: ['Jazz', 'Son'], km: 1, ciudad: 'Lisboa', bio: 'Trompeta con sordina para pisos pequeños.', enlaces: [] },
  { id: 'nuno', nombre: 'Nuno', instrumentos: ['Batería'], nivel: 'Inicial', generos: ['Rock', 'Blues'], km: 4, ciudad: 'Lisboa', bio: 'Dos años tocando. Busco gente con paciencia.', enlaces: [] },
  { id: 'ines', nombre: 'Inês', instrumentos: ['Bajo'], nivel: 'Medio', generos: ['Funk'], km: 1, ciudad: 'Lisboa', bio: 'Trío de funk en Graça. Nos falta batería.', enlaces: [] },
];

// j8 es el grupo de la jam 8. «yo» marca los mensajes propios.
const CHATS = {
  j8: { nuevos: 2, mensajes: [
    { de: 'Teo', hora: 'Ayer, 20:12', t: 'Somos cuatro. Con una trompeta más lo tenemos.' },
    { yo: true, hora: 'Ayer, 20:30', t: 'Llevo guitarra y un ampli pequeño.' },
    { de: 'Lucía', hora: '12:05', t: '¿Hay micro para la voz?' },
    { de: 'Teo', hora: '12:09', t: 'Hay dos, con pies.' },
  ] },
  olga: { nuevos: 0, mensajes: [
    { de: 'Olga', hora: 'Lunes, 18:40', t: 'Vi que buscabas contrabajo para tocar bossa.' },
    { yo: true, hora: 'Lunes, 19:02', t: 'Sí. ¿Conoces la del viernes en Campo de Ourique?' },
    { de: 'Olga', hora: 'Lunes, 19:05', t: 'Voy a esa. Pide plaza y nos vemos allí.' },
  ] },
};

const yo = {
  nombre: 'Tú', instrumentos: ['Guitarra'], nivel: 'Medio', generos: ['Jazz', 'Bossa'], ciudad: 'Lisboa', bio: '', enlaces: [],
  dispo: { ciudad: '', desde: '', hasta: '', texto: '' }, precisa: false,
  avisos: { recordatorio: true, cambios: true, nuevas: true, mensajes: true },
};
