---
created: 2026-12-26
last_updated: 2026-12-27
---

# Vagantes — state

Qué es verdad ahora. Lo que ya pasó vivirá en `state-history.md`.

## Project

**Vagantes** — cartelera de jams para músicos, en cualquier ciudad. App web con servidor.
Requisitos y decisiones: `PRD.md`.

## Status

- **Retomar por:** las pruebas reales pendientes (móvil, también con su lector de pantalla, correo y avisos por los servicios reales) y lo que falta antes de abrir el registro
- **Fase:** draft
- PRD y diseño (`design.md`) aprobados el 2026-12-26. Repo local, sin remoto
- Orden aprobado: 1 base, 2 cartelera sin cuenta, 3 acceso, 4 jams, 5 músicos y perfil, 6 chat, bloqueos y denuncias, 7 avisos, 8 instalación. Commit local al terminar cada uno
- Hechos los ocho: cartelera sin cuenta, acceso, jams (crear, plazas, aprobación, repeticiones, locales, historial y «Mis jams»), músicos (perfil, fechas anunciadas, jams para personas elegidas, exportar y borrar la cuenta), chat con bloqueos y denuncias, avisos en dispositivos o por correo, e instalación con página sin conexión, copias cifradas y contenedores para autoalojarla. Cómo arrancarla: `README.md`
- Autoalojamiento probado en la VM `arr` el 2026-12-27: imagen, Caddy, copia y restauración
- Probada con NVDA 2026.3.1 y Firefox el 2026-12-27: cartelera, mapa, acceso, crear jam, plazas, chat, perfil, avisos, cuenta, bloqueos y denunciar. Los formularios usan `enhance` de `src/lib/forms.ts`, no el de SvelteKit: mantiene el foco. Los campos obligatorios llevan `aria-required`, no `required`
- Sin probar con lector de pantalla: Chrome, TalkBack, VoiceOver, la administración de denuncias y recurrir
- Sin probar: proveedor de correo real, avisos por los servicios reales y móvil real
- Aspecto y pantallas de la maqueta aprobados el 2026-12-27: Cartel, con vista en líneas y modo oscuro. Los otros dos, Salidas y Códice, en `.backups` de CODELAB
- Empieza de cero. La versión anterior es JamFinder, en `0_draft/liveapp`: no se reutiliza su código ni sus planes

## TODO

- [ ] Elegir proveedor de correo antes de abrir el registro
- [ ] Confirmar las obligaciones legales de la instancia pública antes de abrir el registro
- [ ] Comprobar dominios y marcas del nombre
