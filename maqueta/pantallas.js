// Crear jam, músicos, chats, denuncia y perfil. Usa lo definido en maqueta.js.

const campo = (nombre, control, extra = '') => `<label class="campo"><span>${nombre}</span>${control}${extra}</label>`;
const opciones = (ops, v) => ops.map((o) => { const [k, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(t)}</option>`; }).join('');
const fichas = (nombre, lista, puestas) => `<div class="fichas">${lista.map((v) => `<label><input type="checkbox" name="${nombre}" value="${esc(v)}"${puestas.includes(v) ? ' checked' : ''}><span>${esc(v)}</span></label>`).join('')}</div>`;
const radios = (nombre, ops, v) => `<div class="fichas">${ops.map(([k, t]) => `<label><input type="radio" name="${nombre}" value="${k}"${k === v ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
// Conserva el orden en que se marcan: el primer género da el color del cartel.
const alternar = (a, v, si) => (si ? [...a.filter((x) => x !== v), v] : a.filter((x) => x !== v));

/* Crear y corregir jam */

const NO_REPITE = 'No se repite';
const REPETIR = [NO_REPITE, 'Cada semana', 'Cada dos semanas', 'Cada mes'];
const CENTRO = [-9.139, 38.7145];
let b; // borrador
let editada;

function crear(id) {
  const j = porId(id);
  editada = j && (j.origen === 'local' || mios[j.id] === 'organizo') ? j : null;
  b = editada
    ? { ...editada, sinLimite: !editada.plazas, plazas: editada.plazas || 5, repite: editada.repite ?? NO_REPITE }
    : { origen: 'usuario', titulo: '', texto: '', dia: HOY, hora: '20:00', fin: '22:00', ahora: false, repite: NO_REPITE, zona: '', lugar: '', pos: CENTRO, generos: [], busca: [], nivel: 'Todos', plazas: 5, sinLimite: false, aprobar: true };
  vista.className = 'crear-jam';
  vista.innerHTML = `<h1 class="titulo">${!editada ? 'Crear jam' : editada.origen === 'local' ? 'Corregir jam' : 'Editar jam'}</h1>
  <div class="con-muestra"><form id="f-jam">
    ${editada ? '' : `<fieldset><legend>Quién la organiza</legend>${radios('origen', [['usuario', 'Yo'], ['local', 'Un bar o local']], b.origen)}</fieldset>`}
    <fieldset><legend>Qué es</legend>
      ${campo('Título', `<input name="titulo" required maxlength="60" value="${esc(b.titulo)}">`)}
      ${campo('Descripción', `<textarea name="texto" rows="3" maxlength="600">${esc(b.texto)}</textarea>`)}
      <div class="campo"><span id="l-gen">Géneros. El primero da el color al cartel</span><div role="group" aria-labelledby="l-gen">${fichas('generos', GENEROS, b.generos)}</div></div>
      <div class="campo"><span id="l-bus">Instrumentos que faltan</span><div role="group" aria-labelledby="l-bus">${fichas('busca', INSTRUMENTOS, b.busca)}</div></div>
      ${campo('Nivel', `<select name="nivel">${opciones([['Todos', 'Todos los niveles'], ...NIVELES], b.nivel)}</select>`)}
    </fieldset>
    <fieldset><legend>Cuándo</legend>
      <div data-si="propia">${radios('cuando', [['fecha', 'En una fecha'], ['ahora', 'Ahora mismo']], b.ahora ? 'ahora' : 'fecha')}</div>
      <div class="fila">
        <div data-si="fecha">${campo('Día', `<input type="date" name="dia" required min="${HOY}" value="${b.dia}">`)}</div>
        <div data-si="fecha">${campo('Empieza', `<input type="time" name="hora" required value="${b.hora}">`)}</div>
        ${campo('Termina', `<input type="time" name="fin" value="${b.fin ?? ''}">`)}
      </div>
      <p class="nota" data-si="ahora">Sale de la cartelera sola al terminar.</p>
      <div data-si="fecha">${campo('Repetición', `<select name="repite">${opciones(REPETIR.includes(b.repite) ? REPETIR : [...REPETIR, b.repite], b.repite)}</select>`)}</div>
      <p class="nota">Hora de Lisboa</p>
    </fieldset>
    <fieldset><legend>Dónde</legend>
      ${campo('Barrio o zona, a la vista de cualquiera', `<input name="zona" required value="${esc(b.zona)}">`)}
      ${campo('<span data-si="propia">Dirección</span><span data-si="local">Nombre y dirección del local</span>', `<input name="lugar" required autocomplete="off" value="${esc(b.lugar)}">`)}
      <button type="button" data-punto>Marcar el punto en el mapa</button>
      <div id="punto" hidden><p class="nota">Mueve el mapa hasta dejar la marca en el sitio.</p><div class="diana"><div id="lienzo-punto"><p>Cargando el mapa…</p></div></div></div>
    </fieldset>
    <fieldset data-si="propia"><legend>Plazas</legend>
      <div class="fila"><div data-si="limite">${campo('En total, contigo', `<input type="number" name="plazas" min="2" max="40" required value="${b.plazas}">`)}</div>
      <label class="casilla"><input type="checkbox" name="sinLimite"${b.sinLimite ? ' checked' : ''}><span>Sin límite</span></label></div>
      <label class="casilla"><input type="checkbox" name="aprobar"${b.aprobar ? ' checked' : ''}><span>Apruebo yo cada plaza. La dirección solo la ven las personas que apruebe</span></label>
    </fieldset>
    <fieldset data-si="propia"><legend>Quién la ve</legend>
      ${radios('visibilidad', [['publica', 'Cualquiera'], ['lista', 'Solo quien yo elija']], b.visible ? 'lista' : 'publica')}
      <div data-si="lista" class="campo"><span id="l-vis">Personas</span><div role="group" aria-labelledby="l-vis">${fichas('visible', MUSICOS.filter((m) => !bloqueados.has(m.id)).map((m) => m.nombre), b.visible ?? [])}</div></div>
    </fieldset>
    <div class="acciones"><button class="principal">${editada ? 'Guardar cambios' : 'Publicar'}</button><a class="boton" href="${editada ? `#jam/${editada.id}` : '#'}">Descartar</a></div>
  </form>
  <aside class="muestra carteles" aria-label="Así queda el cartel" inert></aside></div>`;
  ajustarJam();
}

function jamDeBorrador() {
  const local = b.origen === 'local';
  const j = { ...b, titulo: b.titulo.trim() || 'Sin título', dia: b.ahora ? HOY : b.dia || HOY, hora: b.ahora ? '17:40' : b.hora || '--:--', plazas: local || b.sinLimite ? 0 : Math.max(2, +b.plazas || 2), aprobar: !local && b.aprobar, generos: b.generos.length ? b.generos : ['Otro'], repite: b.ahora || b.repite === NO_REPITE ? undefined : b.repite, visible: local ? undefined : b.visible };
  const [x, y] = [(j.pos[0] - CENTRO[0]) * 87, (j.pos[1] - CENTRO[1]) * 111];
  j.km = Math.max(1, Math.round(Math.hypot(x, y)));
  j.zona = b.zona.trim() || 'Zona';
  delete j.sinLimite;
  if (!editada) Object.assign(j, { id: 0, dentro: local ? undefined : ['Tú'], quien: local ? undefined : 'Tú' });
  return j;
}

function ajustarJam() {
  const f = $('#f-jam');
  const ver = { propia: b.origen === 'usuario', local: b.origen === 'local', fecha: !b.ahora, ahora: b.ahora, limite: !b.sinLimite, lista: !!b.visible };
  f.querySelectorAll('[data-si]').forEach((e) => (e.hidden = !ver[e.dataset.si]));
  // Un campo oculto no debe bloquear el envío.
  f.querySelectorAll('input,select,textarea').forEach((c) => (c.disabled = !!c.closest('[data-si][hidden]')));
  $('[name=generos]').setCustomValidity(b.generos.length ? '' : 'Elige al menos un género');
  $('[name=visible]').setCustomValidity(b.visible && !b.visible.length ? 'Elige al menos a una persona' : '');
  $('.muestra').innerHTML = tarjeta(jamDeBorrador());
}

function cambiarJam(c) {
  if (['generos', 'busca', 'visible'].includes(c.name)) b[c.name] = alternar(b[c.name] ?? [], c.value, c.checked);
  else if (c.name === 'cuando') b.ahora = c.value === 'ahora';
  else if (c.name === 'visibilidad') b.visible = c.value === 'lista' ? [] : undefined;
  else if (c.name === 'origen') { b.origen = c.value; if (c.value === 'local') b.ahora = false; } else b[c.name] = c.type === 'checkbox' ? c.checked : c.value;
  if (c.name === 'origen') $('[name=cuando][value=fecha]').checked = !b.ahora;
  ajustarJam();
}

const CAMPOS = { titulo: 'título', texto: 'descripción', dia: 'día', hora: 'hora', fin: 'final', repite: 'repetición', zona: 'zona', lugar: 'lugar', pos: 'punto en el mapa', generos: 'géneros', busca: 'instrumentos', nivel: 'nivel' };

function publicar() {
  const j = jamDeBorrador();
  let texto = 'Publicada';
  if (editada) {
    const que = Object.keys(CAMPOS).filter((k) => JSON.stringify(editada[k]) !== JSON.stringify(j[k]) && (editada[k] || j[k]));
    if (editada.origen === 'local' && que.length) {
      const antes = Object.fromEntries([...que, 'km'].map((k) => [k, editada[k]]));
      j.historial = [{ que: `Tú, ahora mismo: ${enumerar(que.map((k) => CAMPOS[k]))}`, antes }, ...(editada.historial ?? [])];
      confirmadas.add(editada.id);
      dudas.delete(editada.id);
    }
    Object.assign(editada, j);
    texto = que.length || editada.origen !== 'local' ? 'Cambios guardados' : 'Sin cambios';
  } else {
    j.id = Math.max(...JAMS.map((x) => x.id)) + 1;
    if (j.origen === 'local') confirmadas.add(j.id);
    else {
      mios[j.id] = 'organizo';
      CHATS[`j${j.id}`] = { nuevos: 0, mensajes: [] };
      if (j.aprobar) j.peticiones = ['Olga', 'Nuno'].filter((n) => !bloqueados.has(musico(n).id));
    }
    JAMS.push(j);
  }
  location.hash = `#jam/${editada?.id ?? j.id}`;
  avisar(texto);
}

async function marcarPunto(boton) {
  $('#punto').hidden = false;
  boton.hidden = true;
  const lienzo = $('#lienzo-punto');
  try {
    const abierto = await abrirMapa(lienzo, b.pos, 14);
    if (!abierto) return;
    abierto.m.getCanvas().focus();
    abierto.m.on('moveend', () => {
      const c = abierto.m.getCenter();
      b.pos = [c.lng, c.lat];
      if ($('.muestra')) ajustarJam();
    });
  } catch (e) {
    console.error(e);
    lienzo.innerHTML = '<p>No se ha podido cargar el mapa. Puedes publicar sin marcar el punto.</p>';
  }
}

/* Músicos */

const filtroM = { genero: '', instrumento: '', nivel: '', solo: '' };
const rango = (d) => {
  const [a, z] = [d.desde, d.hasta].map((x) => fecha(x, { day: 'numeric', month: 'long' }));
  return d.desde.slice(0, 7) === d.hasta.slice(0, 7) ? `del ${+d.desde.slice(8)} al ${z}` : `del ${a} al ${z}`;
};
const dispoLista = (d) => d?.ciudad && d.desde && d.hasta && d.desde <= d.hasta && d.hasta >= HOY;
const paso = (d) => (dispoLista(d) ? `<p class="paso"><b>En ${esc(d.ciudad)} ${rango(d)}</b>${d.texto ? ` ${esc(d.texto)}` : ''}</p>` : '');

const anuncio = (m) => `<article class="anuncio">
  <h3>${m.id ? `<a href="#musico/${m.id}">` : ''}${esc(m.instrumentos.join(', ') || 'Instrumento')}${m.id ? '</a>' : ''}</h3>
  <p class="nombre">${esc(m.nombre)}</p>
  <p>${esc(m.generos.join(', '))}. Nivel ${esc(m.nivel.toLowerCase())}</p>
  ${m.bio ? `<p>${esc(m.bio)}</p>` : ''}
  <p class="lejos">${m.ciudad === 'Lisboa' || !m.ciudad ? '' : `De ${esc(m.ciudad)}. `}${m.km ? distancia(m).replace(/^./, (c) => c.toUpperCase()) : ''}</p>
  ${paso(m.dispo)}
</article>`;

const musicosFiltrados = () => MUSICOS.filter((m) =>
  !bloqueados.has(m.id) &&
  (!filtroM.genero || m.generos.includes(filtroM.genero)) &&
  (!filtroM.instrumento || m.instrumentos.includes(filtroM.instrumento)) &&
  (!filtroM.nivel || m.nivel === filtroM.nivel) &&
  (!filtroM.solo || dispoLista(m.dispo))).sort((x, y) => x.km - y.km);

const resultadosM = () => musicosFiltrados().map(anuncio).join('') || '<div class="vacio"><p>Nadie así en Lisboa ahora mismo.</p><button data-limpiar-m>Quitar filtros</button></div>';
const selectorM = (k, nombre, todo, ops) => campo(nombre, `<select data-filtro-m="${k}"><option value="">${todo}</option>${opciones(ops, filtroM[k])}</select>`);
const usados = (k) => [...new Set(MUSICOS.flatMap((m) => m[k]))].sort((x, y) => x.localeCompare(y, 'es'));

function musicos() {
  vista.className = 'musicos';
  vista.innerHTML = `<h1 class="titulo">Músicos en Lisboa</h1>
  ${cajaFiltros(filtroM, `<form class="filtros" aria-label="Filtros">
    ${selectorM('instrumento', 'Instrumento', 'Cualquiera', usados('instrumentos'))}
    ${selectorM('genero', 'Género', 'Todos', usados('generos'))}
    ${selectorM('nivel', 'Nivel', 'Todos', NIVELES)}
    ${selectorM('solo', 'Mostrar', 'Todos', [['paso', 'De paso estos días']])}
  </form>`)}<div id="gente" class="anuncios">${resultadosM()}</div>`;
}

function fichaMusico(id) {
  const m = MUSICOS.find((x) => x.id === id);
  if (!m) return musicos();
  const dato = (t, d) => (d ? `<div><dt>${t}</dt><dd>${d}</dd></div>` : '');
  const suyas = JAMS.filter((j) => j.dentro?.includes(m.nombre) && !j.visible);
  const fuera = bloqueados.has(id);
  vista.className = 'musico';
  vista.innerHTML = `<a class="volver" href="#musicos">Volver a músicos</a>
  <h1 class="titulo">${esc(m.nombre)}</h1>
  <p class="oficio">${esc(m.instrumentos.join(', '))}</p>
  ${paso(m.dispo)}
  <p class="texto">${esc(m.bio)}</p>
  <dl>${dato('Géneros', esc(m.generos.join(', ')))}${dato('Nivel', esc(m.nivel))}${dato('Ciudad', esc(m.ciudad))}${dato('Ahora', distancia(m))}${dato('Enlaces', m.enlaces.map(esc).join(', '))}${dato('Va a', suyas.map((j) => `<a href="#jam/${j.id}">${esc(j.titulo)}</a>`).join(', '))}</dl>
  <div class="acciones">${fuera ? `<button class="principal" data-bloquear="${id}">Desbloquear</button>` : `<a class="boton principal" href="#chat/${id}">Escribir</a>`}</div>
  <div class="secundarias">${fuera ? '' : `<button data-silenciar="${id}" aria-pressed="${silenciados.has(id)}">${silenciados.has(id) ? 'Silencio puesto' : 'Silenciar'}</button><button data-bloquear="${id}">Bloquear</button>`}<a href="#denunciar/${id}">Denunciar</a></div>`;
}

/* Chats */

function nombreChat(id) {
  if (/^j\d+$/.test(id)) return porId(id.slice(1))?.titulo;
  return MUSICOS.find((m) => m.id === id)?.nombre;
}
function chatsVisibles() {
  return Object.entries(CHATS)
    .filter(([id]) => nombreChat(id) && !bloqueados.has(id) && (!/^j\d/.test(id) || ['dentro', 'organizo'].includes(mios[id.slice(1)])))
    .map(([id, c]) => ({ id, ...c, nuevos: silenciados.has(id) ? 0 : c.nuevos }));
}
const deBloqueado = (m) => m.de && bloqueados.has(musico(m.de)?.id);

function chats(id) {
  const grupo = /^j\d+$/.test(id ?? '');
  const puede = id && nombreChat(id) && !bloqueados.has(id) && (!grupo || ['dentro', 'organizo'].includes(mios[id.slice(1)]));
  if (puede) (CHATS[id] ??= { nuevos: 0, mensajes: [] }).nuevos = 0;
  const lista = chatsVisibles().filter((c) => c.mensajes.length || c.id === id || c.id[0] === 'j');
  vista.className = `chats${puede ? ' abierto' : ''}`;
  vista.innerHTML = `<h1 class="titulo">Chats</h1><div class="dos">
  <ul class="hilos">${lista.map((c) => { const u = c.mensajes.filter((m) => !deBloqueado(m)).at(-1); return `<li><a href="#chat/${c.id}"${c.id === id ? ' aria-current="true"' : ''}><b>${esc(nombreChat(c.id))}</b>${c.nuevos ? `<span class="nuevos">${c.nuevos}<span class="oculto"> nuevos</span></span>` : ''}<span class="ultimo">${u ? `${u.yo ? 'Tú: ' : c.id[0] === 'j' && /^j\d/.test(c.id) ? `${esc(u.de)}: ` : ''}${esc(u.t)}` : 'Sin mensajes'}</span></a></li>`; }).join('') || '<li>Todavía no hay chats.</li>'}</ul>
  ${puede ? hilo(id, grupo) : '<p class="elige">Elige un chat</p>'}</div>`;
  const m = $('.mensajes');
  if (m) m.scrollTop = m.scrollHeight;
}

const hilo = (id, grupo) => `<section class="hilo" aria-label="Chat con ${esc(nombreChat(id))}">
  <a class="volver" href="#chats">Todos los chats</a>
  <header><h2><a href="${grupo ? `#jam/${id.slice(1)}` : `#musico/${id}`}">${esc(nombreChat(id))}</a></h2><a href="#denunciar/${id}">Denunciar</a></header>
  <ol class="mensajes" tabindex="0" aria-label="Mensajes">${CHATS[id].mensajes.filter((m) => !deBloqueado(m)).map((m) => `<li class="${m.yo ? 'mio' : ''}"><p class="de">${m.yo ? '<span class="oculto">Tú, </span>' : grupo ? `${esc(m.de)}, ` : ''}${esc(m.hora)}</p><p>${esc(m.t)}</p></li>`).join('')}</ol>
  <form id="f-mensaje"><label class="oculto" for="mensaje">Mensaje</label><input id="mensaje" autocomplete="off" maxlength="1000" placeholder="Mensaje"><button class="principal">Enviar</button></form>
  <p class="nota">Sin cifrado de extremo a extremo: quien administra este servidor podría leerlo.</p>
</section>`;

/* Denunciar */

function denunciar(id) {
  const nombre = nombreChat(id ?? '');
  if (!nombre) return lista();
  const suyos = (CHATS[id]?.mensajes ?? []).filter((m) => !m.yo && !deBloqueado(m));
  const persona = !/^j\d+$/.test(id);
  vista.className = 'denuncia';
  vista.innerHTML = `<h1 class="titulo">Denunciar</h1><p class="oficio">${persona ? '' : 'Chat de '}${esc(nombre)}</p>
  <form id="f-denuncia" data-de="${id}">
    <fieldset><legend>Motivo</legend>${radios('motivo', [['acoso', 'Acoso'], ['peligro', 'Peligro en una jam'], ['falso', 'Se hace pasar por otra persona'], ['spam', 'Publicidad'], ['otro', 'Otro']], '')}
    ${campo('Qué ha pasado', '<textarea name="texto" rows="4"></textarea>')}</fieldset>
    ${suyos.length ? `<fieldset><legend>Mensajes que se adjuntan</legend><p class="nota">Solo se envían los que marques.</p>${suyos.map((m, i) => `<label class="casilla"><input type="checkbox" name="adjunto" value="${i}"><span>${persona ? '' : `<b>${esc(m.de)}:</b> `}${esc(m.t)}</span></label>`).join('')}</fieldset>` : ''}
    ${persona && !bloqueados.has(id) ? '<label class="casilla"><input type="checkbox" name="bloquear"><span>Bloquear también</span></label>' : ''}
    <p class="nota">La revisa una persona. Recibirás la decisión explicada y podrás recurrirla.</p>
    <div class="acciones"><button class="principal">Enviar denuncia</button><a class="boton" href="${persona ? `#musico/${id}` : `#chat/${id}`}">Descartar</a></div>
  </form>`;
  $('[name=motivo]').required = true;
}

/* Perfil */

const AVISOS = { recordatorio: 'Recordatorio 24 h y 2 h antes de una jam', cambios: 'Cambios en las jams a las que vas', nuevas: 'Jams nuevas en las ciudades y géneros que sigues', mensajes: 'Mensajes' };

function perfil() {
  const d = yo.dispo;
  const casilla = (n, v, t) => `<label class="casilla"><input type="checkbox" name="${n}"${v ? ' checked' : ''}><span>${t}</span></label>`;
  vista.className = 'perfil';
  vista.innerHTML = `<h1 class="titulo">Perfil</h1><div class="con-muestra"><form id="f-perfil">
    <fieldset><legend>Cómo te ven</legend>
      ${campo('Nombre', `<input name="nombre" maxlength="40" value="${esc(yo.nombre)}">`)}
      <div class="campo"><span id="p-ins">Instrumentos</span><div role="group" aria-labelledby="p-ins">${fichas('instrumentos', INSTRUMENTOS, yo.instrumentos)}</div></div>
      <div class="campo"><span id="p-gen">Géneros</span><div role="group" aria-labelledby="p-gen">${fichas('generos', GENEROS, yo.generos)}</div></div>
      <div class="fila">${campo('Nivel', `<select name="nivel">${opciones(NIVELES, yo.nivel)}</select>`)}${campo('Ciudad', `<input name="ciudad" value="${esc(yo.ciudad)}">`)}</div>
      ${campo('Sobre ti', `<textarea name="bio" rows="3" maxlength="300">${esc(yo.bio)}</textarea>`)}
      ${campo('Enlaces, uno por línea', `<textarea name="enlaces" rows="2">${esc(yo.enlaces.join('\n'))}</textarea>`)}
    </fieldset>
    <fieldset><legend>De viaje</legend>
      ${campo('Ciudad', `<input name="d-ciudad" value="${esc(d.ciudad)}">`)}
      <div class="fila">${campo('Desde', `<input type="date" name="d-desde" min="${HOY}" value="${d.desde}">`)}${campo('Hasta', `<input type="date" name="d-hasta" min="${HOY}" value="${d.hasta}">`)}</div>
      ${campo('Qué buscas', `<input name="d-texto" maxlength="80" value="${esc(d.texto)}">`)}
      <p class="nota">Se borra al pasar las fechas.</p>
    </fieldset>
    <fieldset><legend>Ubicación</legend>${radios('ubicacion', [['no', 'Aproximada, 1 km'], ['si', 'Precisa']], yo.precisa ? 'si' : 'no')}</fieldset>
    <fieldset><legend>Avisos</legend>${Object.entries(AVISOS).map(([k, t]) => casilla(`a-${k}`, yo.avisos[k], t)).join('')}
      <p class="nota">Dos al día de cada tipo como máximo. En iPhone, solo con Vagantes en la pantalla de inicio.</p>
      ${[...siguiendo].map((c) => `<div class="linea"><span>${esc(c)}</span><button type="button" data-seguir="${esc(c)}" aria-pressed="true">Dejar de seguir</button></div>`).join('')}</fieldset>
    <fieldset><legend>Aspecto</legend>${radios('tema', [['sistema', 'Como el sistema'], ['claro', 'Claro'], ['oscuro', 'Oscuro']], tema)}</fieldset>
    ${bloqueados.size ? `<fieldset><legend>Bloqueados</legend>${[...bloqueados].map((id) => `<div class="linea"><span>${esc(nombreChat(id))}</span><button type="button" data-bloquear="${id}">Desbloquear</button></div>`).join('')}</fieldset>` : ''}
    <fieldset><legend>Cuenta</legend><div class="secundarias"><button type="button" data-cuenta="Exportar los datos">Exportar mis datos</button><button type="button" data-cuenta="Cerrar la sesión">Cerrar sesión</button><button type="button" data-cuenta="Borrar la cuenta">Borrar la cuenta</button></div></fieldset>
  </form><aside class="muestra" aria-label="Así te ven" inert>${anuncio(yo)}</aside></div>`;
}

function cambiarPerfil(c) {
  const v = c.type === 'checkbox' ? c.checked : c.value;
  if (['instrumentos', 'generos'].includes(c.name)) yo[c.name] = alternar(yo[c.name], c.value, c.checked);
  else if (c.name === 'enlaces') yo.enlaces = v.split('\n').map((x) => x.trim()).filter(Boolean);
  else if (c.name === 'ubicacion') yo.precisa = v === 'si';
  else if (c.name.startsWith('d-')) yo.dispo[c.name.slice(2)] = v;
  else if (c.name.startsWith('a-')) yo.avisos[c.name.slice(2)] = v;
  else if (c.name === 'tema') { ponerTema(v); recordar('vagantes-tema', v); pintar(); $('[name=tema]:checked').focus(); } else yo[c.name] = v;
  $('.muestra').innerHTML = anuncio(yo);
}

/* Eventos de estas pantallas */

document.addEventListener('input', (e) => {
  if (e.target.form?.id === 'f-jam' && e.target.name) cambiarJam(e.target);
  else if (e.target.form?.id === 'f-perfil' && e.target.name) cambiarPerfil(e.target);
});
document.addEventListener('change', (e) => {
  const k = e.target.dataset?.filtroM;
  if (k) {
    filtroM[k] = e.target.value;
    $('.caja-filtros summary').textContent = rotuloFiltros(filtroM);
    $('#gente').innerHTML = resultadosM();
    const n = musicosFiltrados().length;
    avisar(n === 1 ? '1 músico' : `${n} músicos`);
  } else if (e.target.form?.id === 'f-perfil') avisar('Guardado');
});
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (f.id === 'f-jam') publicar();
  else if (f.id === 'f-mensaje') {
    const t = $('#mensaje').value.trim();
    if (!t) return;
    CHATS[location.hash.split('/')[1]].mensajes.push({ yo: true, hora: '17:40', t });
    pintar();
    $('#mensaje').focus();
  } else if (f.id === 'f-denuncia') {
    if (f.elements.bloquear?.checked) bloqueados.add(f.dataset.de);
    location.hash = '#chats';
    avisar('Denuncia enviada');
  }
});
document.addEventListener('click', (e) => {
  const d = e.target.closest('button')?.dataset;
  if (!d) return;
  if ('punto' in d) marcarPunto(e.target.closest('button'));
  else if ('limpiarM' in d) {
    for (const k in filtroM) filtroM[k] = '';
    pintar();
  } else if (d.silenciar) {
    if (!silenciados.delete(d.silenciar)) silenciados.add(d.silenciar);
    repintar('[data-silenciar]', silenciados.has(d.silenciar) ? 'No te llegarán avisos de sus mensajes' : 'Vuelven los avisos');
  } else if (d.bloquear) {
    if (!bloqueados.delete(d.bloquear)) bloqueados.add(d.bloquear);
    repintar('[data-bloquear]', bloqueados.has(d.bloquear) ? `${nombreChat(d.bloquear)} ya no puede escribirte ni ver tus jams` : `${nombreChat(d.bloquear)} desbloqueado`);
  } else if (d.cuenta) avisar(`${d.cuenta} no funciona en la maqueta`);
});

const pedido = new URLSearchParams(location.search).get('tema');
ponerTema(ESTILO[pedido] ? pedido : tema);
pintar();
