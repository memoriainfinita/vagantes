# Vagantes: PRD

Nombre: Vagantes, «los que van de camino», por los *clerici vagantes* medievales. Libre entre los repos de `memoriainfinita`; dominios y marcas sin comprobar. Anteriores: Jam Mundi, JamFinder.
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
- Se puede ver sin cuenta
- Cada jam muestra fecha y hora con su zona horaria, distancia aproximada, géneros, instrumentos buscados, plazas y participantes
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

- Una jam puede ser periódica («todos los jueves»)
- Al crearla: título, descripción, fecha, ubicación, géneros, plazas, instrumentos necesarios y visibilidad: pública, o solo para las personas que elija quien la crea
- Unirse directamente si es abierta, o pedir plaza
- Quien organiza puede exigir aprobación; entonces la dirección exacta solo la ve quien ha sido aprobado
- Una jam puede ser improvisada: empieza al momento y se retira sola al terminar. Usa la misma ficha, filtros y aprobación que las demás

### Jams de locales

- Cualquiera con cuenta las confirma y corrige. Corregirla cuenta como confirmarla
- La fecha de la última confirmación está a la vista y se renueva con un toque
- A los 3 meses sin confirmar pasa a «sin confirmar»; a los 6 sale de la cartelera
- No se borra: una confirmación la recupera
- Un aviso de que ya no existe muestra la duda en la ficha; tres, de cuentas distintas, la retiran. Una confirmación posterior pone la cuenta a cero
- Los cambios quedan en un historial y se pueden deshacer

## Músicos

- Perfil: instrumentos, nivel, géneros, bio corta, enlaces, ciudad y disponibilidad
- La disponibilidad se escribe a mano, con ciudad y fechas («en Lisboa del 3 al 10, busco tocar»). Aparece al descubrir músicos de esa ciudad y se borra al pasar las fechas
- Descubrir músicos por cercanía, con filtros de género, instrumento y nivel
- Chat individual y de grupo por jam

## Avisos

- Recordatorio 24 h y 2 h antes a los participantes
- Cambios en una jam en la que se participa
- Jams nuevas en las ciudades y géneros que se siguen
- Dos avisos al día por categoría como máximo
- Cada tipo se activa o desactiva por separado

## Privacidad y seguridad

- Ubicación aproximada por defecto: ciudad o punto de alrededor de 1 km. La precisa es opcional
- Bloquear, silenciar y denunciar
- Al bloquear a alguien desaparecen también sus jams y sus mensajes en los grupos
- Límites a cuentas nuevas, iguales para todos y a la vista
- Bloquear actúa al instante; denunciar no castiga por sí solo
- Las denuncias las atienden el autor y alguien de confianza que nombre. Cada decisión se explica y se puede recurrir
- Registro cerrado hasta que haya quien atienda las denuncias; la cartelera es visible desde el principio
- Cada usuario puede exportar sus datos y borrar su cuenta
- Acceso con enlace por correo, sin contraseñas
- [PENDIENTE: confirmar las obligaciones legales de la instancia pública antes de abrir el registro]

## Requisitos

- Sin telemetría
- Accesible
- Móvil primero
- Instalable
- Español e inglés
- Autoalojable
- Licencia GPL-3.0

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
- Supabase, Vercel, Mapbox, OneSignal, Resend y acceso con Google
