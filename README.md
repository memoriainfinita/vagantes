# Vagantes

[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://memoriainfinita.github.io/vagantes/)
[![License: AGPL v3](https://img.shields.io/badge/license-AGPLv3-blue.svg)](LICENSE)
[![SvelteKit](https://img.shields.io/badge/SvelteKit-3-ff3e00.svg)](https://svelte.dev)

Listings of music jams in any city, so that a musician, travelling or at home, finds where and with whom
to play. Free, without telemetry, and made to be self-hosted. In Spanish and English.

**[Try the demo](https://memoriainfinita.github.io/vagantes/)** · **[Guide](docs/guide/README.md)** ([en español](docs/guide/es/README.md))

![Listings of jams in Lisbon, as paper posters on a wall](docs/vagantes-demo.png)

| A jam | On a phone, in the dark | The map |
|---|---|---|
| ![A jam with its seats as strips to tear off](docs/vagantes-jam.png) | ![The listings on a phone, with the dark look](docs/vagantes-phone.png) | ![Jams on a map of Lisbon](docs/vagantes-map.png) |

Everything in the pictures is invented. The demo runs whole in your browser, with invented people: there is
no public instance yet.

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

It needs a server where a process can stay running, an address and an SMTP server:

```sh
cp .env.example .env   # ORIGIN, OPERATOR_NAME, OPERATOR_EMAIL, SMTP_URL and MAIL_FROM are needed
docker compose up -d --build
docker compose exec app node scripts/import-cities.ts
docker compose exec app node scripts/invite.ts --admin   # prints the link of the first account
```

[Running an instance](docs/guide/running.md) has the rest: without Docker, settings, legal duties,
backups and updates.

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

The pictures here and in the guide come from `node scripts/screenshots.ts`, after `pnpm build` and
`pnpm demo:build`.

## The demo

The whole app as static files, with invented people and jams: its server runs in a service worker, in
the browser of whoever visits it. Nothing is sent anywhere, except that the map asks OpenFreeMap for
its tiles. It starts again from nothing after a week. It takes about 6,000 cities, not all of them.

```sh
pnpm demo:build   # writes demo/build, to be served from /vagantes/
pnpm demo:serve   # opens it at http://localhost:4185/vagantes/
pnpm demo:test
```

For another folder, set `DEMO_BASE` when building; empty, for the root of a site. The server has to
answer with `404.html` when a file does not exist, as GitHub Pages does. `DEMO_SITE` is the site it hangs
from, for the picture shown with links to it.

Each push to `main` that passes every check publishes it.

## Checks

```sh
pnpm check
pnpm lint
pnpm test:unit --run
pnpm build && pnpm test:e2e   # needs Chrome, and Firefox from Playwright
```

## License

[AGPL-3.0](LICENSE).

## Credits

Developed by [@memoriainfinita](https://github.com/memoriainfinita) with the assistance of Claude (Anthropic).

Cities from [GeoNames](https://www.geonames.org), CC BY 4.0. Map from
[OpenFreeMap](https://openfreemap.org) with data from OpenStreetMap. The fonts Archivo and
League Gothic use the OFL, next to them in `src/lib/fonts`.
