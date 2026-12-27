# Vagantes

Listings of music jams in any city. Free, without telemetry, and made to be self-hosted.

In development: for now it shows jams, but they cannot be created yet.

## Development

Needs Node 22.18 or later and pnpm.

```sh
pnpm install
pnpm cities   # downloads the list of cities from GeoNames, about 220 MB
pnpm seed     # invented jams in Lisbon
pnpm dev
```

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

## Licence

AGPL-3.0. Cities from [GeoNames](https://www.geonames.org), CC BY 4.0. Map from
[OpenFreeMap](https://openfreemap.org) with data from OpenStreetMap. The fonts Archivo and
League Gothic use the OFL, next to them in `src/lib/fonts`.
