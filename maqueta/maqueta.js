const $ = (s, r = document) => r.querySelector(s);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const vista = $('#vista');
const mios = { 8: 'dentro' }; // id -> 'dentro' | 'pedida' | 'organizo'
const guardadas = new Set();
const confirmadas = new Set();
const dudas = new Set();
const filtro = { cuando: '', km: '', genero: '', instrumento: '', nivel: '', mostrar: '' };
const siguiendo = new Set();
const bloqueados = new Set();
const silenciados = new Set();
let orden = 'fecha';
let mapa = null;

const fecha = (d, o) => new Intl.DateTimeFormat('es', { timeZone: 'UTC', ...o }).format(new Date(d + 'T12:00Z'));
const diaLargo = (d) => (d === HOY ? 'Hoy, ' : '') + fecha(d, { weekday: 'long', day: 'numeric' });
const ocupadas = (j) => (j.dentro?.length ?? 0) + (mios[j.id] === 'dentro' ? 1 : 0);
const porId = (id) => JAMS.find((j) => j.id === +id);
const musico = (nombre) => MUSICOS.find((m) => m.nombre === nombre);
const enlazado = (nombre) => (musico(nombre) ? `<a href="#musico/${musico(nombre).id}">${esc(nombre)}</a>` : esc(nombre));
const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const recordar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
let forma = leer('vagantes-vista') === 'lineas' ? 'lineas' : 'carteles';
const libres = (j) => j.plazas - ocupadas(j);
const oculta = (j) => j.aprobar && !['dentro', 'organizo'].includes(mios[j.id]);
const claseGenero = (j) => 'g-' + j.generos[0].toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
const distancia = (j) => (j.km === 1 ? 'a menos de 1 km' : `a unos ${j.km} km`);

function estado(j) {
  if (mios[j.id] === 'organizo') return ['tuya', 'Organizas'];
  if (mios[j.id] === 'dentro') return ['tuya', 'Vas'];
  if (mios[j.id] === 'pedida') return ['tuya', 'Plaza pedida'];
  if (j.dudosa && !confirmadas.has(j.id)) return ['duda', 'Sin confirmar'];
  if (!j.plazas) return ['abierta', 'Abierta'];
  if (libres(j) === 0) return ['completa', 'Completa'];
  if (libres(j) === 1) return ['casi', 'Casi llena'];
  return ['abierta', 'Abierta'];
}

function plazas(j) {
  if (!j.plazas) return '<p class="plazas-texto">Sin límite de plazas</p>';
  const n = ocupadas(j);
  const l = libres(j);
  const t = l === 0 ? `Las ${j.plazas} plazas están ocupadas` : `${l === 1 ? 'Queda 1 plaza' : `Quedan ${l} plazas`} de ${j.plazas}`;
  const marcas = Array.from({ length: j.plazas }, (_, i) => `<i class="${i < n ? 'ocupada' : 'libre'}"><b>plaza</b></i>`).join('');
  return `<div class="plazas" aria-hidden="true">${marcas}</div><p class="plazas-texto">${t}</p>`;
}

const enumerar = (a) => new Intl.ListFormat('es').format(a.map(esc));

function tarjeta(j) {
  const [clase, texto] = estado(j);
  const busca = j.busca.length ? `Se busca ${enumerar(j.busca).toLowerCase()}` : j.repite ? esc(j.repite) : '';
  return `<article class="jam ${claseGenero(j)} ${clase}">
    <p class="hora"><time datetime="${j.dia}T${j.hora}"><span class="dia-corto" aria-hidden="true">${j.dia === HOY ? 'Hoy' : fecha(j.dia, { weekday: 'long', day: 'numeric' }).replace(/^./, (c) => c.toUpperCase())},</span> ${j.hora}</time>${j.ahora ? '<span class="ahora">Ahora</span>' : ''}</p>
    <h3><a href="#jam/${j.id}">${esc(j.titulo)}</a></h3>
    <p class="generos">${j.generos.map(esc).join(', ')}</p>
    <p class="busca">${busca}</p>
    <p class="donde">${esc(j.zona)}, ${distancia(j)}</p>
    <p class="estado">${texto}</p>
    <div class="cupo">${plazas(j)}</div>
  </article>`;
}

const filtradas = () => JAMS.filter((j) =>
  !bloqueados.has(musico(j.quien)?.id) &&
  (!filtro.mostrar || (filtro.mostrar === 'mias' ? mios[j.id] : guardadas.has(j.id))) &&
  (!filtro.cuando || (filtro.cuando === 'hoy' ? j.dia === HOY : ['2027-01-16', '2027-01-17'].includes(j.dia))) &&
  (!filtro.km || j.km <= +filtro.km) &&
  (!filtro.genero || j.generos.includes(filtro.genero)) &&
  (!filtro.instrumento || j.busca.includes(filtro.instrumento)) &&
  (!filtro.nivel || j.nivel === filtro.nivel || j.nivel === 'Todos'))
  .sort((a, b) => (orden === 'cerca' ? a.km - b.km : 0) || (a.dia + a.hora).localeCompare(b.dia + b.hora));

const unicos = (f) => [...new Set(JAMS.flatMap(f))].sort((a, b) => a.localeCompare(b, 'es')).map((v) => [v, v]);
const selector = (k, nombre, todo, ops) => `<label><span>${nombre}</span><select data-filtro="${k}"><option value="">${todo}</option>${ops.map(([v, t]) => `<option value="${esc(v)}"${filtro[k] === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const ancha = matchMedia('(min-width:761px)');
let filtrosAbiertos = false;
// En pantalla ancha siempre abiertos; en el móvil se pliegan para que se vea la primera jam.
const cajaFiltros = (f, dentro) => `<details class="caja-filtros"${ancha.matches || filtrosAbiertos ? ' open' : ''}><summary>${rotuloFiltros(f)}</summary>${dentro}</details>`;
const rotuloFiltros = (f) => { const n = Object.values(f).filter(Boolean).length; return n ? `Filtros (${n})` : 'Filtros'; };
ancha.addEventListener('change', () => { const c = $('.caja-filtros'); if (c) c.open = ancha.matches || filtrosAbiertos; });
document.addEventListener('toggle', (e) => { if (e.target.matches?.('.caja-filtros') && !ancha.matches) filtrosAbiertos = e.target.open; }, true);
const filtros = () => cajaFiltros(filtro, `<form class="filtros" aria-label="Filtros">
  ${selector('cuando', 'Cuándo', 'Próximos 7 días', [['hoy', 'Hoy'], ['finde', 'Fin de semana']])}
  ${selector('km', 'Distancia', 'Toda la ciudad', [['1', 'Hasta 1 km'], ['3', 'Hasta 3 km']])}
  ${selector('genero', 'Género', 'Todos', unicos((j) => j.generos))}
  ${selector('instrumento', 'Buscan', 'Cualquiera', unicos((j) => j.busca))}
  ${selector('nivel', 'Nivel', 'Todos', NIVELES.map((n) => [n, n]))}
  ${selector('mostrar', 'Mostrar', 'Todas', [['mias', 'Las mías'], ['guardadas', 'Guardadas']])}
</form>`);

const cabeza = () => '<div class="ciudad"><h1>Lisboa</h1><button data-seguir="Lisboa" aria-pressed="' + siguiendo.has('Lisboa') + '">' + (siguiendo.has('Lisboa') ? 'Siguiendo' : 'Seguir ciudad') + '</button></div>';
const opcion = (attr, v, t, activa) => `<button ${attr}="${v}" aria-pressed="${activa}">${t}</button>`;
const modos = () => `<div class="modos">
  <div class="segmento" role="group" aria-label="Orden">${opcion('data-orden', 'fecha', 'Por fecha', orden === 'fecha')}${opcion('data-orden', 'cerca', 'Por cercanía', orden === 'cerca')}</div>
  <div class="segmento" role="group" aria-label="Vista">${opcion('data-forma', 'carteles', 'Carteles', forma === 'carteles')}${opcion('data-forma', 'lineas', 'Líneas', forma === 'lineas')}</div>
</div>`;
const vacio = () => '<div class="vacio"><p>No hay jams así en Lisboa esta semana.</p><a class="boton principal" href="#crear">Crea la primera</a><button data-limpiar>Quitar filtros</button></div>';

function resultados() {
  const js = filtradas();
  if (!js.length) return vacio();
  if (orden === 'cerca') return `<div class="jams">${js.map(tarjeta).join('')}</div>`;
  return [...new Set(js.map((j) => j.dia))]
    .map((d) => `<section class="dia"><h2>${diaLargo(d)}</h2><div class="jams">${js.filter((j) => j.dia === d).map(tarjeta).join('')}</div></section>`)
    .join('');
}

function lista() {
  vista.className = 'lista';
  vista.innerHTML = `${cabeza()}${filtros()}${modos()}<div id="resultados" class="${forma} ${orden}">${resultados()}</div>`;
}

function acciones(j) {
  if (j.origen === 'local') return `<button class="principal" data-confirmar="${j.id}">${confirmadas.has(j.id) ? 'Confirmada por ti' : 'Sigue existiendo'}</button><button data-duda="${j.id}">Ya no existe</button><a class="boton" href="#crear/${j.id}">Corregir datos</a>`;
  if (mios[j.id] === 'organizo') return `<a class="boton principal" href="#crear/${j.id}">Editar</a><a class="boton" href="#chat/j${j.id}">Chat del grupo</a><button data-cancelar="${j.id}">Cancelar la jam</button>`;
  if (mios[j.id] === 'pedida') return `<button data-dejar="${j.id}">Retirar la petición</button><button class="de-maqueta" data-aprobar="${j.id}">Maqueta: simular aprobación</button>`;
  if (mios[j.id]) return `<a class="boton principal" href="#chat/j${j.id}">Chat del grupo</a><button data-dejar="${j.id}">Dejar la plaza</button>`;
  if (libres(j) === 0) return '<p>No quedan plazas.</p>';
  return `<button class="principal" data-unir="${j.id}">${j.aprobar ? 'Pedir plaza' : 'Unirme'}</button>`;
}

function ficha(j) {
  const [clase, texto] = estado(j);
  const dato = (t, d) => `<div><dt>${t}</dt><dd>${d}</dd></div>`;
  const quien = j.origen === 'local'
    ? dato('Confirmada', `${confirmadas.has(j.id) ? 'Ahora mismo' : esc(j.confirmada)}${dudas.has(j.id) ? '. Hay un aviso de que ya no existe' : ''}`)
    : dato('Van', [...j.dentro.map(enlazado), ...(mios[j.id] === 'dentro' ? ['tú'] : [])].join(', ')) + dato('Organiza', enlazado(j.quien));
  vista.className = 'ficha';
  vista.innerHTML = `<a class="volver" href="#">Volver a la cartelera</a>
  <article class="jam grande ${claseGenero(j)} ${clase}">
    <div class="titular">
      <p class="hora"><time datetime="${j.dia}T${j.hora}">${j.hora}</time>${j.ahora ? `<span class="ahora">Ahora, hasta las ${j.fin}</span>` : ''}</p>
      <h1>${esc(j.titulo)}</h1>
      <p class="cuando">${j.repite ? `${esc(j.repite)}. Próxima: ` : ''}${diaLargo(j.dia)}, hora de Lisboa</p>
    </div>
    <div class="cupo">${plazas(j)}</div>
    <div class="cuerpo">
      <p class="texto">${esc(j.texto)}</p>
      <dl>
        ${dato('Géneros', j.generos.map(esc).join(', '))}
        ${j.busca.length ? dato('Se busca', j.busca.map(esc).join(', ')) : ''}
        ${dato('Nivel', j.nivel === 'Todos' ? 'Todos los niveles' : esc(j.nivel))}
        ${dato('Lugar', oculta(j) ? `${esc(j.zona)}, zona aproximada. La dirección se ve cuando ${esc(j.quien)} aprueba tu plaza` : esc(j.lugar))}
        ${quien}
        ${j.visible ? dato('La ven', `Solo ${enumerar(j.visible)}`) : ''}
        <div><dt>Estado</dt><dd class="estado">${texto}</dd></div>
      </dl>
      ${peticiones(j)}
      <div class="acciones">${acciones(j)}</div>
      <div class="secundarias"><button data-guardar="${j.id}" aria-pressed="${guardadas.has(j.id)}">${guardadas.has(j.id) ? 'Guardada' : 'Guardar'}</button><button data-compartir>Copiar enlace</button><a href="#mapa/${j.id}">Ver en el mapa</a></div>
      ${historial(j)}
    </div>
  </article>`;
}

const peticiones = (j) => (j.peticiones?.length ? `<section class="peticiones"><h2>Piden plaza</h2><ul>${j.peticiones.map((n) => `<li><span>${enlazado(n)}, ${esc(musico(n).instrumentos.join(' y ').toLowerCase())}</span><button data-aceptar="${esc(n)}" data-jam="${j.id}"${libres(j) ? '' : ' disabled'}>Aprobar</button><button data-rechazar="${esc(n)}" data-jam="${j.id}">Rechazar</button></li>`).join('')}</ul></section>` : '');

const historial = (j) => (j.historial?.length ? `<details class="historial"><summary>Historial de cambios</summary><ul>${j.historial.map((h, i) => `<li><span>${esc(h.que)}</span>${i === 0 && h.antes ? `<button data-deshacer="${j.id}">Deshacer</button>` : ''}</li>`).join('')}</ul></details>` : '');

const ESTILO = { claro: 'positron', oscuro: 'dark' };

// Cuadrícula fija de 1 km: quien no está aprobado ve el cuadro, nunca un dibujo centrado en la dirección.
const LADO = [0.0115, 0.009];
const cuadro = (p) => p.map((v, i) => Math.floor(v / LADO[i]) * LADO[i]);
const centroCuadro = (p) => cuadro(p).map((v, i) => v + LADO[i] / 2);

async function abrirMapa(lienzo, center, zoom) {
  if (!$('#css-mapa')) document.head.insertAdjacentHTML('beforeend', '<link id="css-mapa" rel="stylesheet" href="vendor/maplibre-gl.css">');
  const gl = await import('./vendor/maplibre-gl.mjs');
  if (!lienzo.isConnected) return null;
  lienzo.innerHTML = '';
  mapa = new gl.Map({
    container: lienzo,
    style: `https://tiles.openfreemap.org/styles/${ESTILO[document.documentElement.dataset.tema]}`,
    center,
    zoom,
    attributionControl: { compact: false },
    locale: { 'Map.Title': 'Mapa', 'NavigationControl.ZoomIn': 'Acercar', 'NavigationControl.ZoomOut': 'Alejar' },
  });
  mapa.addControl(new gl.NavigationControl({ showCompass: false }), 'top-right');
  return { gl, m: mapa };
}

async function verMapa(id) {
  const js = filtradas();
  vista.className = 'mapa';
  vista.innerHTML = `${cabeza()}${filtros()}<div class="partido"><div id="lienzo" role="region" aria-label="Mapa de jams"><p>Cargando el mapa…</p></div><div id="junto">${js.length ? `<ul>${js.map((j) => `<li><a href="#jam/${j.id}"><b>${esc(j.titulo)}</b><span>${fecha(j.dia, { weekday: 'short', day: 'numeric' })}, ${j.hora}. ${esc(j.zona)}${oculta(j) ? ', zona aproximada' : ''}</span></a></li>`).join('')}</ul>` : vacio()}</div></div>`;
  const lienzo = $('#lienzo');
  try {
    const uno = porId(id);
    const abierto = await abrirMapa(lienzo, uno ? (oculta(uno) ? centroCuadro(uno.pos) : uno.pos) : [-9.139, 38.718], uno ? 14 : 12.2);
    if (!abierto) return;
    const { gl, m } = abierto;
    for (const j of js) {
      const a = document.createElement('a');
      a.href = `#jam/${j.id}`;
      a.className = `punto${oculta(j) ? ' aprox' : ''}`;
      a.innerHTML = `<span>${j.hora}</span>`;
      new gl.Marker({ element: a }).setLngLat(oculta(j) ? centroCuadro(j.pos) : j.pos).addTo(m);
      a.setAttribute('aria-label', `${j.titulo}, ${diaLargo(j.dia)} a las ${j.hora}${oculta(j) ? ', zona aproximada' : ''}`);
    }
    m.on('load', () => {
      const color = getComputedStyle(document.documentElement).getPropertyValue('--acento').trim();
      for (const j of js.filter(oculta)) {
        const [x, y] = cuadro(j.pos);
        const anillo = [[x, y], [x + LADO[0], y], [x + LADO[0], y + LADO[1]], [x, y + LADO[1]], [x, y]];
        m.addSource(`z${j.id}`, { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [anillo] } } });
        m.addLayer({ id: `z${j.id}`, type: 'fill', source: `z${j.id}`, paint: { 'fill-color': color, 'fill-opacity': 0.22 } });
      }
    });
  } catch (e) {
    console.error(e);
    lienzo.innerHTML = '<p>El mapa necesita que la maqueta se abra desde un servidor local y con conexión.</p>';
  }
}

const RUTAS = {
  jam: ['lista', (id) => (porId(id) ? ficha(porId(id)) : lista())],
  mapa: ['mapa', verMapa],
  crear: ['', (id) => crear(id)],
  musicos: ['musicos', () => musicos()],
  musico: ['musicos', (id) => fichaMusico(id)],
  chats: ['chats', () => chats()],
  chat: ['chats', (id) => chats(id)],
  denunciar: ['', (id) => denunciar(id)],
  perfil: ['perfil', () => perfil()],
};

function pintar(foco) {
  mapa?.remove();
  mapa = null;
  const [r, id] = location.hash.slice(1).split('/');
  const [seccion, ver] = RUTAS[r] ?? ['lista', lista];
  ver(id);
  document.querySelectorAll('[data-nav]').forEach((a) => {
    if (a.dataset.nav === seccion) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  document.querySelectorAll('[data-tema-poner]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.temaPoner === document.documentElement.dataset.tema));
  const nuevos = chatsVisibles().filter((c) => c.nuevos).length;
  $('[data-nav=chats]').innerHTML = nuevos ? `Chats <span class="nuevos">${nuevos}<span class="oculto"> con mensajes nuevos</span></span>` : 'Chats';
  if (foco) {
    scrollTo(0, 0);
    vista.focus({ preventScroll: true });
  }
}

const oscuroSistema = matchMedia('(prefers-color-scheme: dark)');
let tema = leer('vagantes-tema') ?? 'sistema';
function ponerTema(t) {
  tema = t;
  document.documentElement.dataset.tema = t === 'sistema' ? (oscuroSistema.matches ? 'oscuro' : 'claro') : t;
}
oscuroSistema.addEventListener('change', () => { if (tema === 'sistema') { ponerTema(tema); pintar(); } });

let reloj;
function avisar(t) {
  $('#aviso').textContent = t;
  clearTimeout(reloj);
  reloj = setTimeout(() => ($('#aviso').textContent = ''), 3500);
}
function repintar(sel, t) {
  pintar();
  $(sel)?.focus();
  avisar(t);
}

addEventListener('hashchange', () => pintar(true));
document.addEventListener('submit', (e) => e.preventDefault());
document.addEventListener('change', (e) => {
  const k = e.target.dataset?.filtro;
  if (!k) return;
  filtro[k] = e.target.value;
  $('.caja-filtros summary').textContent = rotuloFiltros(filtro);
  if (vista.className === 'mapa') {
    pintar();
    $(`[data-filtro="${k}"]`).focus();
  } else $('#resultados').innerHTML = resultados();
  const n = filtradas().length;
  avisar(n === 1 ? '1 jam' : `${n} jams`);
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.temaPoner) {
    ponerTema(d.temaPoner);
    recordar('vagantes-tema', tema);
    pintar();
  } else if (d.orden) {
    orden = d.orden;
    pintar();
    $(`[data-orden=${orden}]`).focus();
  } else if (d.forma) {
    forma = d.forma;
    recordar('vagantes-vista', forma);
    pintar();
    $(`[data-forma=${forma}]`).focus();
  } else if (d.aceptar || d.rechazar) {
    const j = porId(d.jam);
    const n = d.aceptar ?? d.rechazar;
    j.peticiones = j.peticiones.filter((p) => p !== n);
    if (d.aceptar) j.dentro.push(n);
    repintar('.acciones a', d.aceptar ? `${n} tiene plaza y ya ve la dirección` : `Petición de ${n} rechazada`);
  } else if (d.cancelar) {
    const j = porId(d.cancelar);
    if (!confirm(`¿Cancelar «${j.titulo}»? Se avisa a quienes van.`)) return;
    JAMS.splice(JAMS.indexOf(j), 1);
    delete mios[j.id];
    location.hash = '';
    avisar('Jam cancelada');
  } else if (d.deshacer) {
    const j = porId(d.deshacer);
    const h = j.historial.shift();
    Object.assign(j, h.antes);
    repintar('.acciones a', 'Cambio deshecho');
  } else if ('limpiar' in d) {
    for (const k in filtro) filtro[k] = '';
    pintar();
  } else if ('seguir' in d) {
    if (!siguiendo.delete(d.seguir)) siguiendo.add(d.seguir);
    repintar(`[data-seguir="${d.seguir}"]`, siguiendo.has(d.seguir) ? `Te avisaremos de jams nuevas en ${d.seguir}` : `Ya no sigues ${d.seguir}`);
  } else if (d.unir) {
    const j = porId(d.unir);
    mios[j.id] = j.aprobar ? 'pedida' : 'dentro';
    repintar('.acciones :is(a,button)', j.aprobar ? `Petición enviada a ${j.quien}` : 'Tienes plaza');
  } else if (d.aprobar) {
    mios[d.aprobar] = 'dentro';
    repintar('.acciones a', 'Plaza aprobada: ya ves la dirección');
  } else if (d.dejar) {
    const pedida = mios[d.dejar] === 'pedida';
    delete mios[d.dejar];
    repintar('[data-unir]', pedida ? 'Petición retirada' : 'Has dejado la plaza');
  } else if (d.confirmar) {
    confirmadas.add(+d.confirmar);
    dudas.delete(+d.confirmar);
    repintar('[data-confirmar]', 'Jam confirmada');
  } else if (d.duda) {
    dudas.add(+d.duda);
    repintar('[data-duda]', 'Aviso enviado. Con tres se retira');
  } else if (d.guardar) {
    const id = +d.guardar;
    if (!guardadas.delete(id)) guardadas.add(id);
    repintar('[data-guardar]', guardadas.has(id) ? 'Guardada' : 'Quitada de guardadas');
  } else if ('compartir' in d) {
    navigator.clipboard?.writeText(location.href).then(() => avisar('Enlace copiado'), () => avisar('No se pudo copiar'));
  }
});

