---
created: 2026-12-26
last_updated: 2026-12-28
---

# Vagantes — state

Qué es verdad ahora. Lo que ya pasó vivirá en `state-history.md`.

## Project

**Vagantes** — cartelera de jams para músicos, en cualquier ciudad. App web con servidor.
Requisitos y decisiones: `PRD.md`.

## Status

- **Retomar por:** decidir dónde se aloja y si se hace la demo sin servidor (Aparcado). Después, publicar el código y las pruebas reales pendientes (móvil, también con su lector de pantalla, correo y avisos por los servicios reales)
- **Fase:** draft
- PRD y diseño (`design.md`) aprobados el 2026-12-26. Repo local, sin remoto
- Orden aprobado: 1 base, 2 cartelera sin cuenta, 3 acceso, 4 jams, 5 músicos y perfil, 6 chat, bloqueos y denuncias, 7 avisos, 8 instalación. Commit local al terminar cada uno
- Hechos los ocho: cartelera sin cuenta, acceso, jams (crear, plazas, aprobación, repeticiones, locales, historial y «Mis jams»), músicos (perfil, fechas anunciadas, jams para personas elegidas, exportar y borrar la cuenta), chat con bloqueos y denuncias, avisos en dispositivos o por correo, e instalación con página sin conexión, copias cifradas y contenedores para autoalojarla. Cómo arrancarla: `README.md`
- Preparada para publicar el 2026-12-28: páginas `/privacy` y `/rules`, responsable de la instancia (`OPERATOR_NAME`, `OPERATOR_EMAIL`; sin ellos no se crean cuentas), motivo «contenido ilegal», acuse de recibo, norma en cada medida, HTTPS obligatorio, `/health`, README con capturas (`node scripts/screenshots.ts`), guías y CI. El CI no se ha ejecutado: no hay remoto
- Mapa de reserva, VersaTiles: probado en claro y oscuro. Se activa en `.env`
- Playwright se queda en 1.66.0: la 1.66.1 pide descargar otro Firefox. TypeScript se queda en 6
- Lo que se rellena antes de que arranque el JavaScript se perdía al hidratar (casillas, opciones y campos con `value` sin `bind`). Lo conserva `keepFilled` de `src/lib/forms.ts`, desde el layout. Varios fallos intermitentes de las pruebas venían de ahí; los demás se atribuyen a la carga de la máquina, y las esperas pasan a 15 s
- La base de datos de las pruebas va a la carpeta temporal del sistema: en `D:` cada escritura tarda unos 60 ms
- Autoalojamiento probado en la VM `arr` el 2026-12-27: imagen, Caddy, copia y restauración. El 2026-12-28, `/health` y la espera de Caddy
- Probada con NVDA 2026.3.1 y Firefox el 2026-12-27: cartelera, mapa, acceso, crear jam, plazas, chat, perfil, avisos, cuenta, bloqueos y denunciar. Los formularios usan `enhance` de `src/lib/forms.ts`, no el de SvelteKit: mantiene el foco. Los campos obligatorios llevan `aria-required`, no `required`
- Sin probar con lector de pantalla: Chrome, TalkBack, VoiceOver, la administración de denuncias y recurrir
- Sin probar: proveedor de correo real, avisos por los servicios reales y móvil real
- Aspecto y pantallas de la maqueta aprobados el 2026-12-27: Cartel, con vista en líneas y modo oscuro. Los otros dos, Salidas y Códice, en `.backups` de CODELAB
- Empieza de cero. La versión anterior es JamFinder, en `0_draft/liveapp`: no se reutiliza su código ni sus planes

## TODO

- [ ] Decidir el alojamiento. Necesita un proceso Node siempre en marcha: un VPS, no un alojamiento web compartido
- [ ] Elegir proveedor de correo antes de abrir el registro. Recomendado: AhaSend. Falta ver si trae apagado el seguimiento de aperturas
- [ ] Consulta legal antes de abrir el registro: si la ley europea de servicios digitales alcanza a un servicio sin actividad económica. La española (LSSI) solo cubre actividades económicas
- [ ] Nombre y correo público del responsable, y segundo administrador
- [ ] Marca: consultar los registros oficiales. `vagantes.org` y `vagantes.app` sin registrar el 2026-12-28
- [ ] Al publicar el repositorio: activar los avisos privados de seguridad, que `SECURITY.md` da por activos, y ver pasar el CI

## Aparcado

- Demo sin servidor para GitHub Pages: la app entera en el navegador, con datos inventados. Probado que el esquema, los ejemplos y crear una cuenta funcionan con `@sqlite.org/sqlite-wasm`; sin probar el servidor de SvelteKit dentro de un service worker
