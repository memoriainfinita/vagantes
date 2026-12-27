# Vagantes

Listings of music jams in any city. Free, without telemetry, and made to be self-hosted.

In development: everything but installing it as an app.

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

```sh
pnpm build
node --env-file=.env build
```

Settings are in `.env.example`. `ORIGIN` must be the public address, or forms are rejected.
It is also the sender of the notices, which without it wait in the queue. Notices to devices need
HTTPS; their keys are made by the app and kept in the database, so a restored copy keeps them.
Signing in needs an SMTP server. Run `pnpm invite --admin` for the first account; the rest are
created with invitations.

Reports are attended by administrators. There should be two, because appeals go to whoever did not
decide first: run `pnpm invite --admin` again for the second one.

## Licence

AGPL-3.0. Cities from [GeoNames](https://www.geonames.org), CC BY 4.0. Map from
[OpenFreeMap](https://openfreemap.org) with data from OpenStreetMap. The fonts Archivo and
League Gothic use the OFL, next to them in `src/lib/fonts`.
