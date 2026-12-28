# Vagantes

Listings of music jams in any city, so that a musician, travelling or at home, finds where and with whom
to play. Free, without telemetry, and made to be self-hosted. In Spanish and English.

![Listings of jams in Lisbon, as paper posters on a wall](docs/listing.png)

| A jam | On a phone, in the dark | The map |
|---|---|---|
| ![A jam with its seats as strips to tear off](docs/jam.png) | ![The listings on a phone, with the dark look](docs/phone.png) | ![Jams on a map of Lisbon](docs/map.png) |

Everything in the pictures is invented.

## What it does

- **Listings without an account:** by city and distance, with filters by date, genre, instrument and level
- **Jams:** open or with approval, once or every week, for everyone or only for those you choose. An exact
  address can stay hidden until someone is approved
- **Jams at bars:** anyone with an account adds, confirms and corrects them. Those that nobody confirms
  fade away
- **Musicians:** by city, with the dates when they will be passing through
- **Chat** of each jam and between two people, with blocking and reports attended by people
- **Notices** on devices or by email, each kind on or off
- **Installable**, and the jams you go to open without a connection
- Works without JavaScript, with the keyboard and with a screen reader

What it keeps about people, for how long and who sees it is at `/privacy` in every instance.

## Running it

With Docker, and an address that points to the server:

```sh
cp .env.example .env   # ORIGIN, OPERATOR_NAME, OPERATOR_EMAIL, SMTP_URL and MAIL_FROM are needed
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
- `OPERATOR_NAME` and `OPERATOR_EMAIL` say, at `/privacy`, who answers for the instance. Without them
  nobody can create an account
- Whoever opens an instance to others has legal duties, such as data protection. `/privacy` and `/rules`
  describe what the app does, but check that they are enough where you are
- Signing in needs an SMTP server
- Notices to devices need HTTPS. Their keys are made by the app and kept in the database
- `pnpm invite --admin` prints the link of the first account. The rest are created with invitations
- Administrators attend the reports. There should be two, because appeals go to whoever did not
  decide first: run it again for the second one
- The map comes from OpenFreeMap, which may close without notice. `.env.example` has another one
- `/health` answers `ok` while the app and its database work

To update, take a copy first: the database changes by itself when the new version starts, and an older one
does not open it.

```sh
docker compose exec app node scripts/backup.ts   # with BACKUP_DIR and BACKUP_KEY
git pull && docker compose up -d --build
```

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

## Development

Needs Node 22.18 or later and pnpm.

```sh
pnpm install
pnpm cities   # downloads the list of cities from GeoNames, about 220 MB
pnpm seed     # invented jams in Lisbon
pnpm dev
pnpm invite --admin   # prints the link to create the first account
```

To write code, see [CONTRIBUTING.md](CONTRIBUTING.md). To report a vulnerability, [SECURITY.md](SECURITY.md).

In development emails are not sent: they are saved in `data/mail`.

## Demo

The whole app as static files, with invented people and jams: its server runs in a service worker, in
the browser of whoever visits it. Nothing is sent anywhere, except that the map asks OpenFreeMap for
its tiles. It starts again from nothing after a week. It takes about 6,000 cities, not all of them.

```sh
pnpm demo:build   # writes demo/build, to be served from /vagantes/
pnpm demo:serve   # opens it at http://localhost:4185/vagantes/
pnpm demo:test
```

For another folder, set `DEMO_BASE` when building; empty, for the root of a site. The server has to
answer with `404.html` when a file does not exist, as GitHub Pages does.

## Checks

```sh
pnpm check
pnpm lint
pnpm test:unit --run
pnpm build && pnpm test:e2e   # needs Chrome, and Firefox from Playwright
```

## Licence

AGPL-3.0. Cities from [GeoNames](https://www.geonames.org), CC BY 4.0. Map from
[OpenFreeMap](https://openfreemap.org) with data from OpenStreetMap. The fonts Archivo and
League Gothic use the OFL, next to them in `src/lib/fonts`.
