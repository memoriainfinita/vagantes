# Montar una instancia

Cada instancia es independiente: sus personas, sus jams y sus denuncias. Necesita un servidor donde un proceso pueda estar siempre en marcha, una dirección que apunte a él y un servidor SMTP para enviar correos. No basta un alojamiento web que solo sirva archivos o PHP.

## Con Docker

```sh
git clone https://github.com/memoriainfinita/vagantes.git && cd vagantes
cp .env.example .env   # hacen falta ORIGIN, OPERATOR_NAME, OPERATOR_EMAIL, SMTP_URL y MAIL_FROM
docker compose up -d --build
docker compose exec app node scripts/import-cities.ts
docker compose exec app node scripts/invite.ts --admin
```

Caddy pide el certificado. La última orden escribe el enlace de la primera cuenta; las demás se crean con invitaciones.

## Sin Docker

Con Node 22.18 o posterior, pnpm y un proxy que ponga HTTPS:

```sh
pnpm install && pnpm build
pnpm cities
node --env-file=.env build
pnpm invite --admin
```

## Ajustes

Están todos en [.env.example](../../../.env.example), cada uno con para qué sirve.

- `ORIGIN` tiene que ser la dirección pública, o los formularios se rechazan y los avisos se quedan en la cola
- `OPERATOR_NAME` y `OPERATOR_EMAIL` dicen, en `/privacy`, quién responde de la instancia. Sin ellos nadie puede crear una cuenta
- Los avisos a dispositivos necesitan HTTPS. Sus claves las hace la app y se guardan en la base de datos
- El mapa viene de OpenFreeMap, que puede cerrar sin aviso. En `.env.example` hay otro
- `/health` responde `ok` mientras la app y su base de datos funcionan

## A qué obliga

- Quien abre una instancia a otras personas tiene obligaciones legales, como la protección de datos. `/privacy` y `/rules` describen lo que hace la app, pero comprueba que basten donde estás
- Quien administra [atiende las denuncias](reporting.md#atender-denuncias). Conviene que haya dos personas, porque los recursos van a quien no decidió primero: repite `invite --admin` para la segunda

## Copias de seguridad

`pnpm backup key` escribe dos claves. La pública va en `BACKUP_KEY`; la privada solo sirve para restaurar, y hay que guardarla fuera del servidor. Con `BACKUP_DIR`, la app deja allí una copia cifrada cada día y guarda las de dos semanas. Envía también esa carpeta a otra máquina, con su `erased.txt`: dice qué cuentas se han borrado desde entonces, para que restaurar no las devuelva.

```sh
pnpm restore data/backups/vagantes-2027-01-14.db.gz.age private-key.txt   # con la app parada
```

Con Docker, usa `BACKUP_DIR=/data/backups`, y para restaurar:

```sh
docker compose stop app
docker compose run --rm -v ./private-key.txt:/key.txt:ro app \
  node scripts/restore.ts /data/backups/vagantes-2027-01-14.db.gz.age /key.txt
docker compose start app
```

Todas las sesiones se cierran, y hay que volver a activar los avisos en cada dispositivo. La base de datos que había se conserva al lado: bórrala cuando no la necesites. Las copias son archivos gzip cifrados con [age](https://age-encryption.org), así que `age -d` y `gunzip` las abren sin la app.

## Actualizar

Haz antes una copia: la base de datos cambia sola al arrancar la versión nueva, y una anterior no la abre.

```sh
docker compose exec app node scripts/backup.ts   # con BACKUP_DIR y BACKUP_KEY
git pull && docker compose up -d --build
```
