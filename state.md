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

- **Retomar por:** el paso 6, chat, bloqueos y denuncias con su pantalla, y la petición de un local de no aparecer
- **Fase:** draft
- PRD y diseño (`design.md`) aprobados el 2026-12-26. Repo local, sin remoto
- Orden aprobado: 1 base, 2 cartelera sin cuenta, 3 acceso, 4 jams, 5 músicos y perfil, 6 chat, bloqueos y denuncias, 7 avisos, 8 instalación. Commit local al terminar cada uno
- Hechos del 1 al 5: cartelera sin cuenta, acceso, jams (crear, plazas, aprobación, repeticiones, locales, historial y «Mis jams»), y músicos (perfil, fechas anunciadas, jams para personas elegidas, exportar y borrar la cuenta). Cómo arrancarla: `README.md`
- Quedan para su paso: en el 6, ampliar exportar y borrar con lo que añada; en el 7, avisar de invitaciones, cambios, respuestas y plazas libres. Hasta entonces se ven al abrir la app
- Sin probar: proveedor de correo real, móvil real y lector de pantalla
- Aspecto y pantallas de la maqueta aprobados el 2026-12-27: Cartel, con vista en líneas y modo oscuro. Los otros dos, Salidas y Códice, en `.backups` de CODELAB
- Empieza de cero. La versión anterior es JamFinder, en `0_draft/liveapp`: no se reutiliza su código ni sus planes

## TODO

- [ ] Elegir proveedor de correo antes de abrir el registro
- [ ] Confirmar las obligaciones legales de la instancia pública antes de abrir el registro
- [ ] Comprobar dominios y marcas del nombre
