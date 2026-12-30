---
created: 2026-12-26
last_updated: 2026-12-30
---

# Vagantes — state

Qué es verdad ahora. Lo que ya pasó vivirá en `state-history.md`.

## Project

**Vagantes** — cartelera de jams para músicos, en cualquier ciudad. App web con servidor.
Requisitos y decisiones: `PRD.md`.

## Status

- **Retomar por:** decidir dónde se aloja la app. Después, las pruebas reales pendientes (lector de pantalla del móvil, correo y avisos por los servicios reales)
- Última sesión (2026-12-29): el usuario probó la demo en su móvil y la dio por buena, sin anotar qué móvil ni navegador. Solo pidió una barra más pequeña: a 760 px o menos queda en una línea, con el resto en «Opciones». Publicada
- **Fase:** publicado (código y demo, 2026-12-28; sin instancia pública)
- PRD y diseño (`design.md`) aprobados el 2026-12-26. Repo público `memoriainfinita/vagantes`; demo en https://memoriainfinita.github.io/vagantes/
- Orden aprobado: 1 base, 2 cartelera sin cuenta, 3 acceso, 4 jams, 5 músicos y perfil, 6 chat, bloqueos y denuncias, 7 avisos, 8 instalación. Commit local al terminar cada uno
- Hechos los ocho: cartelera sin cuenta, acceso, jams (crear, plazas, aprobación, repeticiones, locales, historial y «Mis jams»), músicos (perfil, fechas anunciadas, jams para personas elegidas, exportar y borrar la cuenta), chat con bloqueos y denuncias, avisos en dispositivos o por correo, e instalación con página sin conexión, copias cifradas y contenedores para autoalojarla. Cómo arrancarla: `README.md`
- Preparada para publicar el 2026-12-28: páginas `/privacy` y `/rules`, responsable de la instancia (`OPERATOR_NAME`, `OPERATOR_EMAIL`; sin ellos no se crean cuentas), motivo «contenido ilegal», acuse de recibo, norma en cada medida, HTTPS obligatorio, `/health`, README, `CONTRIBUTING.md`, `SECURITY.md` y CI. Los avisos privados de seguridad están activados en GitHub
- Guía por objetivos en inglés y español, en `docs/guide/`. Sus capturas, las del README y la imagen que sale al compartir la demo las hace `node scripts/screenshots.ts`, tras `pnpm build` y `pnpm demo:build`
- El CI publica la demo en Pages con cada push a `main`, si pasa todo lo demás. Firefox no tiene ahí WebGL sin pantalla: las pruebas que dibujan el mapa (`@map`) van aparte, con ventana en una pantalla virtual, y el resto sin ventana. Las de ventana van de una en una y con una sola página cada una: con más de una ventana abierta, dos veces se quedó un clic esperando para siempre (borrar la cuenta y aprobar una plaza). Se atribuye a que Firefox deja de dibujar la ventana tapada, sin haberlo reproducido. Si pasa con una sola ventana, la causa es otra
- Demo sin servidor, en `demo/`, desde el 2026-12-28: la misma app en un service worker, con SQLite en el navegador, probada en Chrome y Firefox. Órdenes en `README.md`. Permite verla como cualquier persona inventada y enseña los correos. Sin avisos a dispositivos ni copias. Publicada en GitHub Pages. Probada por el usuario en un móvil real el 2026-12-29. Sin comprobar en Safari
- La primera apertura de la demo es la más pesada: prepara la base de datos en el navegador. Las ciudades, que eran lo que más tardaba, entran en bloque desde el 2026-12-28. No medirla ni probarla con la grabación de Playwright (`--trace`): en Chrome hace que la primera apertura pase de 15 s la mitad de las veces, y sin ella 0 de 32
- Las direcciones internas pasan por `resolve()`: la app puede colgar de una carpeta. Su service worker (`/offline` y avisos) sigue suponiendo la raíz
- Auditoría del 2026-12-28, corregida con pruebas que fallan sin los arreglos: los números de cuentas, jams y denuncias ya no se reutilizan (una suspensión se levantaba al decidir otra denuncia con el mismo número), desde una sola red ya no se pueden agotar los correos de otra persona (desde tres o más, sí), lo borrado se sobrescribe en el disco, restaurar una copia cierra todas las sesiones, «Deshacer» no vuelve a un local retirado y las fechas canceladas al cambiar el día se recuperan si se vuelve atrás
- Las migraciones se aplican con las claves ajenas apagadas y se comprueban al final. Si la base de datos es de una versión anterior, después se compacta para quitar lo borrado. Una prueba de migración tiene que partir de `at(n)` con n menor que el número de migraciones, o no migra nada
- Mapa de reserva, VersaTiles: probado en claro y oscuro. Se activa en `.env`
- Playwright se queda en 1.66.0: la 1.66.1 pide descargar otro Firefox. TypeScript se queda en 6
- Lo que se rellena antes de que arranque el JavaScript se perdía al hidratar (casillas, opciones y campos con `value` sin `bind`). Lo conserva `keepFilled` de `src/lib/forms.ts`, desde el layout. Varios fallos intermitentes de las pruebas venían de ahí; los demás se atribuyen a la carga de la máquina, y las esperas pasan a 15 s
- La base de datos de las pruebas va a la carpeta temporal del sistema: en `D:` cada escritura tarda unos 60 ms
- Autoalojamiento probado en la VM `arr` el 2026-12-27: imagen, Caddy, copia y restauración. El 2026-12-28, `/health` y la espera de Caddy
- Probada con NVDA 2026.3.1 y Firefox el 2026-12-27: cartelera, mapa, acceso, crear jam, plazas, chat, perfil, avisos, cuenta, bloqueos y denunciar. Los formularios usan `enhance` de `src/lib/forms.ts`, no el de SvelteKit: mantiene el foco. Los campos obligatorios llevan `aria-required`, no `required`
- Sin probar con lector de pantalla: Chrome, TalkBack, VoiceOver, la administración de denuncias y recurrir
- Sin probar: proveedor de correo real, avisos por los servicios reales, y la app con servidor en un móvil real
- Aspecto y pantallas de la maqueta aprobados el 2026-12-27: Cartel, con vista en líneas y modo oscuro. Los otros dos, Salidas y Códice, en `.backups` de CODELAB
- Empieza de cero. La versión anterior es JamFinder, en `0_draft/liveapp`: no se reutiliza su código ni sus planes

## TODO

- [ ] Decidir el alojamiento. Necesita un proceso Node siempre en marcha: un VPS, no un alojamiento web compartido
- [ ] Elegir proveedor de correo antes de abrir el registro. Recomendado: AhaSend. Falta ver si trae apagado el seguimiento de aperturas
- [ ] Consulta legal antes de abrir el registro: si la ley europea de servicios digitales alcanza a un servicio sin actividad económica. La española (LSSI) solo cubre actividades económicas
- [ ] Nombre y correo público del responsable, y segundo administrador
- [ ] Marca: consultar los registros oficiales. `vagantes.org` y `vagantes.app` sin registrar el 2026-12-28
