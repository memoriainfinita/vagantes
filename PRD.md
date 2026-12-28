# Vagantes: PRD

Nombre: Vagantes, «los que van de camino», por los *clerici vagantes* medievales. Libre entre los repos de `memoriainfinita`. El 2026-12-28 `vagantes.org` y `vagantes.app` no estaban registrados; marcas sin comprobar en los registros oficiales. Anteriores: Jam Mundi, JamFinder.
Estado: draft. Se empieza de cero; no se reutiliza el código de JamFinder.

## Qué es

Una cartelera de jams para músicos, en cualquier ciudad.

## Para qué

- Que un músico, de viaje o en su ciudad, encuentre dónde y con quién tocar

## Para quién

- Músicos de todos los niveles
- Sin objetivos económicos: gratuita y libre
- Mayores de 18 años, declarados al crear la cuenta. No impide mentir, y la app lo dice. La cartelera la ve cualquiera

## Cartelera

- Es el centro de la app
- Se puede ver sin cuenta. Sin cuenta se ve cuántas personas van, no quiénes
- Busca por radio desde el centro de la ciudad, así que incluye los alrededores. «Hoy» es el día de esa ciudad
- Cada jam muestra fecha y hora con su zona horaria, distancia aproximada, géneros, instrumentos buscados, plazas, participantes, idiomas, equipo que hay y si cuesta algo
- Filtros por fecha, distancia, género, instrumento y nivel
- Orden por cercanía o por fecha
- Guardar, compartir enlace y ver en mapa
- Estados: abierta, casi llena y completa
- Sin jams en la zona, invita a crear la primera

## Jams

Dos orígenes:

| Origen | Quién la publica |
|---|---|
| Creada por un usuario | Quien la organiza |
| Ya existente en un bar o local | Cualquiera que la conozca |

- Una jam puede ser periódica («todos los jueves»). Las plazas son por fecha; a quien ya se aprobó no se le vuelve a aprobar. Se puede cambiar o cancelar una sola fecha
- Si se libera una plaza, se avisa a quienes la guardaron. No hay lista de espera
- Puede acabar pasada la medianoche
- Al crearla: título, descripción, fecha, ubicación, géneros, plazas, instrumentos necesarios, idiomas, equipo, coste y visibilidad: pública, o solo para las personas que elija quien la crea
- Unirse directamente si es abierta, o pedir plaza
- Quien organiza puede exigir aprobación; entonces la dirección exacta solo la ve quien ha sido aprobado
- Una jam puede ser improvisada: empieza al momento, necesita hora de fin y se retira sola al terminar. Usa la misma ficha, filtros y aprobación que las demás

### Jams de locales

- Cualquiera con cuenta las confirma y corrige. Corregirla cuenta como confirmarla
- La fecha de la última confirmación está a la vista y se renueva con un toque
- A los 3 meses sin confirmar pasa a «sin confirmar»; a los 6 sale de la cartelera
- No se borra: una confirmación la recupera
- Un aviso de que ya no existe muestra la duda en la ficha; tres, de cuentas distintas, la retiran. Una confirmación posterior pone la cuenta a cero
- Los cambios quedan en un historial y se pueden deshacer
- Las cuentas nuevas pueden avisar, pero su aviso no cuenta para retirarla
- Al crear una, se avisa de las parecidas. Dos repetidas se pueden unir
- Un local puede pedir, sin cuenta, no aparecer: se retira y no se vuelve a publicar

## Músicos

- Solo se ven con cuenta, igual que sus viajes
- Sin fotos
- Perfil: instrumentos, idiomas, nivel, géneros, bio corta, enlaces, ciudad y disponibilidad
- La disponibilidad se escribe a mano, con ciudad y fechas («en Lisboa del 3 al 10, busco tocar»). Aparece al descubrir músicos de esa ciudad y se borra al pasar las fechas
- Descubrir músicos por cercanía, con filtros de género, instrumento y nivel
- Chat individual y de grupo por jam
- A un desconocido se le puede enviar un solo mensaje hasta que responda
- El chat de grupo se borra 30 días después de la última fecha. Quien entra solo ve lo posterior; quien sale deja de verlo

## Avisos

- Recordatorio 24 h y 2 h antes a los participantes
- Cambios en una jam en la que se participa
- Jams nuevas en las ciudades y géneros que se siguen
- Mensajes de chat, agrupados por conversación
- Los de jams nuevas, dos al día como máximo. Los demás no se limitan: una cancelación siempre llega
- Cada tipo se activa o desactiva por separado

## Privacidad y seguridad

- La ubicación de las personas es siempre aproximada: ciudad o cuadro de alrededor de 1 km
- Bloquear, silenciar y denunciar
- Al bloquear a alguien desaparecen también sus jams y sus mensajes en los grupos, y sale de las jams de quien bloquea. Una jam pública la sigue viendo cualquiera, y la app lo dice
- Denunciar se puede sin cuenta
- Límites a cuentas nuevas, iguales para todos y a la vista: durante el primer mes, tres jams propias activas a la vez y tres de locales por semana. Unirse no tiene límite
- Bloquear actúa al instante; denunciar no castiga por sí solo
- Las denuncias las atienden el autor y alguien de confianza que nombre. Cada decisión se explica y se puede recurrir; el recurso lo revisa la otra persona
- Registro solo por invitación hasta que haya quien atienda las denuncias; la cartelera es visible desde el principio
- Cada usuario puede exportar sus datos y borrar su cuenta. Al borrarla, sus jams se cancelan con aviso y sus correcciones en locales quedan sin nombre
- Acceso con enlace por correo, sin contraseñas
- Cada instancia dice quién la administra, cómo escribirle, qué guarda y hasta cuándo, y sus normas. Sin responsable no se pueden crear cuentas
- [PENDIENTE: confirmar las obligaciones legales de la instancia pública antes de abrir el registro: RGPD, que no parece exceptuar un servicio gratuito, y ley europea de servicios digitales]

## Requisitos

- Sin telemetría
- Accesible
- Móvil primero
- Instalable
- Español e inglés
- Autoalojable. Cada instancia es independiente
- Las jams a las que se va, con su dirección, se abren sin conexión
- Licencia AGPL-3.0: quien ofrezca una versión modificada como servicio publica sus cambios

## Tecnología

- App web con servidor
- Una instancia pública del autor, en un servidor alquilado en la UE. Cualquiera puede montar la suya
- Un solo servidor y una sola base de datos, sin Redis
- Mapa y avisos sin servicios que rastreen
- Detalle en `design.md`

## Fuera

- Puntuación de confianza oculta y marcas ocultas en las cuentas
- Comprobación de edad con selfie o IA
- Jams que no se pueden editar ni deshacer
- Aviso automático al llegar a una ciudad: una web cerrada no puede vigilar la ubicación
- Emisión continua de ubicación y modo «disponible» que muestre personas en el mapa
- Pagos y funciones premium
- Métricas de retención y captación por ciudades
- Videollamadas
- Fotos de perfil y de jams
- Ubicación precisa de las personas
- Supabase, Vercel, Mapbox, OneSignal, Resend y acceso con Google
