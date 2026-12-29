# Vagantes: diseño

Aprobado el 2026-12-26. Requisitos en `PRD.md`.

## Piezas

| Pieza | Elección | Descartado |
|---|---|---|
| Aplicación | SvelteKit 3 con TypeScript y `adapter-node`: un solo proceso sirve web y datos | React: la cartelera debe llegar escrita desde el servidor |
| Base de datos | SQLite en un archivo, con `better-sqlite3` | PostgreSQL: otro servicio que mantener. Compensa con varios servidores a la vez |
| Mapa | MapLibre con OpenFreeMap, cargado solo al abrirlo. Dirección configurable por instancia | Alojar el mapa entero: unos 300 GB |
| Ciudades | GeoNames `cities500` en el servidor, unas 238.000, con nombres en español e inglés, CC BY 4.0 con atribución. El punto exacto se marca a mano | Buscador de direcciones externo |
| Chat | SSE para recibir y peticiones normales para enviar | WebSocket |
| Avisos | Web Push con VAPID, y correo como reserva | OneSignal y similares |
| Correo | SMTP configurable, proveedor europeo | Envío desde el propio servidor |
| Acceso | Enlace por correo con botón de confirmar, más un código | Enlace que entra al abrirlo: los filtros de correo lo gastan |

## Reglas

### Ubicación

- La dirección exacta no sale del servidor sin aprobación, cuando la jam la exige
- El punto aproximado es el centro del cuadro de una cuadrícula fija de 1 km. Se guarda aparte al crear la jam y no cambia entre peticiones
- Distancia, filtros, orden y mapa usan solo el punto aproximado cuando la jam exige aprobación. El mapa dibuja el cuadro, no un círculo alrededor de la dirección
- La posición de quien busca se redondea en el navegador antes de enviarla

### Fechas

- La zona horaria sale de la ciudad. Una hora de fin anterior a la de inicio es del día siguiente
- Cada fecha de una jam periódica es una fila: tiene sus plazas y se cambia o cancela por separado
- Se guardan la hora local, la zona horaria y la regla de repetición. «Jueves a las 21:00» sigue a las 21:00 tras el cambio de hora

### Plazas

- La comprobación y la reserva van en la misma transacción
- Entre 2 y 40 contando a quien organiza, o sin límite. La aprobación viene activada al crear
- Aprobar vale también para las demás fechas de esa jam. Quitar una plaza retira a esa persona de esa jam en las fechas que quedan
- Quien es rechazado no puede volver a pedir plaza en esa fecha
- Quien organiza no deja su plaza: cancela
- Los nombres de quienes organizan y van solo se ven con cuenta; las peticiones, solo quien organiza

### Crear y cambiar

- El punto del mapa tiene que estar a 50 km o menos de la ciudad; la fecha, dentro de un año como mucho
- Una jam improvisada empieza al publicarla, exige hora de fin y no se repite
- Cambiar la hora de una jam periódica respeta las fechas cambiadas por separado. Cambiar el día o la repetición cancela las que tenían gente y quita las demás; si se vuelve atrás, las canceladas así se recuperan
- Una sola fecha cancelada se puede recuperar; la jam periódica cancelada entera, no
- Crear, unirse y corregir funcionan sin JavaScript

### Jams de locales

- Parecida: otra de un local a 250 m o menos. Se avisa antes de publicar y se puede publicar igualmente
- Unir dos deja una fuera de la cartelera y su enlace lleva a la otra. Se puede separar desde el historial
- Deshacer devuelve la jam a como estaba antes de ese cambio, incluido lo que vino después, y queda como otro cambio más

### Cuentas nuevas

- Durante los primeros 30 días: tres jams propias activas a la vez y tres de locales por semana. Unirse no tiene límite
- Sus avisos de que una jam ya no existe se ven, pero no cuentan para retirarla, y no pueden unir dos repetidas
- Los límites se ven al crear y en la cuenta

### Acceso

- Código de 6 cifras y enlace: 15 minutos y un solo uso. El código solo vale en el navegador que lo pidió y se gasta a los cinco fallos
- La respuesta es la misma exista o no la cuenta: siempre se envía un correo, y a quien no la tiene le dice que no la tiene
- Límites por hora: a una misma dirección de correo, 5 correos pedidos desde una red y 15 en total; 30 correos y 60 códigos por red. Lo que se pide desde una red no agota lo que puede recibir otra persona, o se le podría impedir entrar. Se cuentan en memoria; las IP no se guardan
- La base de datos guarda solo el resumen criptográfico de códigos, enlaces y sesiones
- La sesión termina a los 90 días sin usarla y se puede cerrar desde otro dispositivo. De cada una se guarda el navegador, el sistema y el último uso
- El correo se cambia con un código enviado al nuevo; al anterior se le avisa
- Invitaciones: un enlace por persona, 30 días. Con un mes de cuenta, cinco; quien administra la instancia, sin límite. La primera cuenta sale de `pnpm invite --admin`

### Músicos

- De cada persona se guarda la ciudad, nada más preciso. La distancia es entre ciudades
- Sale en la lista quien tiene un instrumento y una ciudad, o fechas anunciadas en ella. Sin instrumentos no sale, y la app lo dice
- Hasta cinco anuncios de fechas, cada uno con ciudad y una nota. Se borran al pasar
- La ficha enseña las jams públicas a las que va, nunca las privadas

### Jams para quien elijas

- Solo las de usuario. Las ven quien organiza y las personas invitadas; para el resto no existen, ni con el enlace
- Se invita buscando por nombre. Solo salen quienes tienen instrumentos en su perfil o han tocado con quien busca
- Quitar a alguien le quita también la plaza. Cada persona invitada puede quitársela de «Mis jams»
- Al pasar una jam pública a privada, quienes ya van o lo pidieron quedan invitados

### Exportar y borrar

- La descarga es un archivo JSON con lo propio, sin nombres de otras personas
- Borrar es inmediato y se confirma escribiendo el correo
- Las jams con más gente quedan canceladas, sin descripción, dirección ni autor, hasta que pasa la fecha. Las demás se borran
- Las correcciones en jams de locales quedan sin nombre

### Avisos

- Cola en la base de datos: sobrevive a los reinicios. Un envío que falla se repite hasta cinco veces, cada vez más tarde
- Van a los dispositivos que cada persona active. Sin ninguno, o si fallan, por correo
- Un dispositivo queda ligado a su sesión: al cerrarla deja de recibir
- Recordatorios un día y dos horas antes. Si la jam cambia de hora, se repiten
- Los cambios llegan a quien va, a quien pidió plaza y a quien la guardó, cada cual de sus fechas
- Una plaza libre en una jam completa se cuenta a quienes la guardaron, se libere como se libere
- Las jams nuevas se juntan en dos turnos, a las 10 y a las 18 de la primera ciudad seguida, a 25 km o menos. Sin géneros elegidos, todos
- Los mensajes se agrupan por chat. Por correo se avisa una vez hasta que se abre, sin decir qué pone
- Cada tipo se apaga por separado. Los correos de cuenta y denuncias no se pueden apagar
- No se avisa a quien pierde su plaza por un bloqueo ni a quien está bloqueado por quien organiza
- El servidor solo envía a los servicios de Google, Mozilla, Apple y Microsoft, y a los que se añadan en `PUSH_ORIGINS`
- Cincuenta invitaciones al día por persona

### Chat

- Al chat de una jam se entra con la plaza aprobada y se sale al dejar la última fecha, o antes si se quiere. Las jams de locales no tienen chat
- Desconocido es quien no ha compartido una jam contigo. Nadie empieza más de diez conversaciones con desconocidos al día, ni envía más de 30 mensajes por minuto
- Lo que llega en directo solo dice que hay algo nuevo; la página vuelve a pedirlo y el servidor decide qué puede ver
- Una conversación silenciada no cuenta como nueva

### Bloqueos

- Quien bloquea y quien es bloqueado dejan de verse en la lista de músicos y no pueden escribirse ni invitarse
- La persona bloqueada pierde sus plazas en las próximas jams de quien la bloquea. No se le avisa
- En la jam de otra persona, quien bloquea sigue viendo el nombre de la persona bloqueada, para saber que irá. Al revés no

### Denuncias

- El servidor adjunta el mensaje guardado, a partir de su identificador; no acepta el texto que envíe el navegador
- En un chat de grupo, los mensajes elegidos dicen a quién se denuncia: todos de la misma persona
- Quien denuncia sin cuenta y deja un correo recibe un acuse con el enlace para seguirla
- Una medida dice qué norma no se ha cumplido, de las siete de `/rules`
- Decisiones: sin medidas, advertencia, retirar la jam o suspender la cuenta. Nadie decide sobre algo que le implica
- Un solo recurso por denuncia. La segunda decisión sustituye a la primera y deshace su medida, salvo las jams canceladas por una suspensión
- Una cuenta suspendida puede ver el motivo, recurrir, descargar sus datos y borrarse. Nada más
- A la persona denunciada nunca se le dice quién denunció ni qué contó, y no se la avisa si no hay medidas
- Sin cuenta se siguen con un enlace. Cinco por hora y red
- Se borran seis meses después de la última decisión
- Un local retirado no se puede volver a publicar a menos de 30 metros ni en la misma dirección, tampoco deshaciendo un cambio

### Datos

- Copia diaria de la base de datos, cifrada con `age` para una clave que no está en el servidor. Se guardan dos semanas
- Al restaurar se vuelven a borrar las cuentas borradas después de la copia, y no se reenvían avisos antiguos. Se cierran todas las sesiones: en la copia puede haber alguna cerrada después
- Lo borrado se sobrescribe en el archivo de la base de datos, y el diario de escritura se vacía al borrar una cuenta y cada hora
- Los números de cuentas, jams y denuncias no se reutilizan: lo que dejan atrás, como una suspensión o un enlace, pasaría a otra persona
- Géneros, instrumentos e idiomas se guardan como claves y se traducen al mostrarlos

### Responsable

- `OPERATOR_NAME` y `OPERATOR_EMAIL` salen en `/privacy`. Sin los dos no se crean cuentas
- `/privacy` dice qué se guarda, hasta cuándo, quién lo ve y por qué empresas pasa. Al cambiar un plazo o un proveedor hay que cambiarla
- Las IP se olvidan de la memoria al pasar la hora, vuelva o no quien las usó
- `/health` responde solo si la base de datos responde. Con `ORIGIN` en HTTPS, los navegadores no vuelven a entrar sin él

### Privacidad que la app explica

- El chat no va cifrado de extremo a extremo: quien administra la instancia podría leerlo
- Una denuncia adjunta solo los mensajes que elige quien denuncia
- Las peticiones del mapa van a OpenFreeMap a través de Cloudflare. No usa cookies ni guarda la IP en sus registros de acceso
- Los avisos pasan cifrados por Apple, Google o Mozilla
- En iPhone, los avisos requieren añadir la app a la pantalla de inicio

### Instalación y sin conexión

- Se instala desde el navegador. En iPhone y iPad, a mano desde Compartir
- Sin conexión se abre una sola página: las próximas jams a las que se va o que se organizan, con dirección, hora y material
- Esa página se renueva al usar la app, al apuntarse o dejar una jam y al llegar un aviso. Al salir de la cuenta se vacía
- Si la sesión se cierra desde otro dispositivo, lo guardado se queda hasta que se abra la app con conexión

## Aspecto

Referencia: `maqueta/`, que se abre con `python maqueta/servir.py`.

- Carteles de papel pegados en la pared. El primer género da el color
- Cada plaza es una tira que se arranca. El número de plazas va también escrito
- Dos vistas de la cartelera: carteles y líneas. Se recuerda la elegida
- Claro, oscuro o como el sistema. En oscuro, los mismos carteles con menos luz
- Los músicos son anuncios de papel sin color, con el instrumento por titular. Las fechas de paso van en una franja
- League Gothic para títulos y Archivo para texto, servidas por la propia app
- En móvil, navegación abajo y filtros plegados
- Al crear una jam o editar el perfil, el resultado se ve al lado mientras se escribe

## Pruebas

En el equipo de desarrollo, con Node 24.9 y SQLite 3.50.4, el 2026-12-26:

| Prueba | Resultado |
|---|---|
| Cercanía, fecha y género entre 300.000 jams inventadas | mediana 11 ms, p99 73 ms |
| Lo mismo con escritura continua | mediana 12 ms, p99 59 ms |
| 200 peticiones desde 8 procesos para 6 plazas | 6 aceptadas |
| Jueves a las 21:00 en Madrid, antes y después del cambio de hora | 21:00 las tres semanas |

- Se usó `node:sqlite`. La app usa `better-sqlite3`, porque Node 24.9 aún marca el suyo como experimental
- Avisos: probados con un servicio falso en el mismo equipo. Sin probar con los de Google, Mozilla, Apple y Microsoft
- Correo: enviado a un servidor SMTP falso en el mismo equipo. Sin probar con un proveedor real

Con el código de la app, 300.000 jams en 300 ciudades, el 2026-12-27:

| Prueba | Resultado |
|---|---|
| Cartelera de 7 días, 25 km | mediana 16 ms, p99 113 ms |
| Cartelera de 30 días, 50 km, por cercanía | mediana 21 ms, p99 197 ms |

- Escribir las fechas de 15.000 jams periódicas tardaba 4,4 s seguidos. Ahora va en tandas de 100

## Pendiente

- [PENDIENTE: proveedor de correo, antes de abrir el registro]
- OpenFreeMap puede cerrar sin aviso. Reserva: VersaTiles, que se pone en `MAP_STYLE_LIGHT` y `MAP_STYLE_DARK`. Tampoco garantiza el servicio
