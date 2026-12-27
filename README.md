# Vagantes

Listings of music jams in any city. Free, without telemetry, and made to be self-hosted.

In development.

## Development

Needs Node 22.18 or later and pnpm.

```sh
pnpm install
pnpm cities   # downloads the list of cities from GeoNames, about 220 MB
pnpm seed     # invented jams in Lisbon
pnpm dev
pnpm invite --admin   # prints the link to create the first account
```

In development emails are not sent: they are saved in `data/mail`.

## Checks

```sh
pnpm check
pnpm lint
pnpm test:unit --run
pnpm build && pnpm test:e2e   # needs Chrome, and Firefox from Playwright
```

## Running it

With Docker, and an address that points to the server:

```sh
cp .env.example .env   # ORIGIN, SMTP_URL and MAIL_FROM are needed
docker compose up -d --build
docker compose exec app node scripts/import-cities.ts
docker compose exec app node scripts/invite.ts --admin
```

Caddy asks for the certificate. Without Docker, and with a proxy that provides HTTPS:

```sh
pnpm install && pnpm build
pnpm cities
node --env-file=.env build
pnpm invite --admin
```

- `ORIGIN` must be the public address, or forms are rejected and notices wait in the queue
- Signing in needs an SMTP server
- Notices to devices need HTTPS. Their keys are made by the app and kept in the database
- `pnpm invite --admin` prints the link of the first account. The rest are created with invitations
- Administrators attend the reports. There should be two, because appeals go to whoever did not
  decide first: run it again for the second one

## Backups

`pnpm backup key` prints two keys. The public one goes in `BACKUP_KEY`; the private one is only for
restoring, and must be kept outside the server. With `BACKUP_DIR` set, the app leaves an encrypted copy
there each day and keeps two weeks of them. Send that folder to another machine too, with its
`erased.txt`: it says which accounts were erased since, so that restoring does not bring them back.

```sh
pnpm restore data/backups/vagantes-2027-01-14.db.gz.age private-key.txt   # with the app stopped
```

With Docker, use `BACKUP_DIR=/data/backups`, and to restore:

```sh
docker compose stop app
docker compose run --rm -v ./private-key.txt:/key.txt:ro app \
  node scripts/restore.ts /data/backups/vagantes-2027-01-14.db.gz.age /key.txt
docker compose start app
```

The database that was there is kept beside it. The copies are gzip files encrypted with
[age](https://age-encryption.org), so `age -d` and `gunzip` open them without the app.

## Licence

AGPL-3.0. Cities from [GeoNames](https://www.geonames.org), CC BY 4.0. Map from
[OpenFreeMap](https://openfreemap.org) with data from OpenStreetMap. The fonts Archivo and
League Gothic use the OFL, next to them in `src/lib/fonts`.
