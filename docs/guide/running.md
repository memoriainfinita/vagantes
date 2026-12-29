# Running an instance

Each instance is independent: its own people, jams and rules to attend. It needs a server where a process can stay running, an address that points to it, and an SMTP server to send emails. Web hosting that only serves files or PHP is not enough.

## With Docker

```sh
git clone https://github.com/memoriainfinita/vagantes.git && cd vagantes
cp .env.example .env   # ORIGIN, OPERATOR_NAME, OPERATOR_EMAIL, SMTP_URL and MAIL_FROM are needed
docker compose up -d --build
docker compose exec app node scripts/import-cities.ts
docker compose exec app node scripts/invite.ts --admin
```

Caddy asks for the certificate. The last command prints the link of the first account; the rest are created with invitations.

## Without Docker

With Node 22.18 or later, pnpm, and a proxy that provides HTTPS:

```sh
pnpm install && pnpm build
pnpm cities
node --env-file=.env build
pnpm invite --admin
```

## Settings

They are all in [.env.example](../../.env.example), each with what it is for.

- `ORIGIN` must be the public address, or forms are rejected and notices wait in the queue
- `OPERATOR_NAME` and `OPERATOR_EMAIL` say, at `/privacy`, who answers for the instance. Without them nobody can create an account
- Notices to devices need HTTPS. Their keys are made by the app and kept in the database
- The map comes from OpenFreeMap, which may close without notice. `.env.example` has another one
- `/health` answers `ok` while the app and its database work

## What it asks of you

- Whoever opens an instance to others has legal duties, such as data protection. `/privacy` and `/rules` describe what the app does, but check that they are enough where you are
- Administrators [attend the reports](reporting.md#attending-reports). There should be two, because appeals go to whoever did not decide first: run `invite --admin` again for the second one

## Backups

`pnpm backup key` prints two keys. The public one goes in `BACKUP_KEY`; the private one is only for restoring, and must be kept outside the server. With `BACKUP_DIR` set, the app leaves an encrypted copy there each day and keeps two weeks of them. Send that folder to another machine too, with its `erased.txt`: it says which accounts were erased since, so that restoring does not bring them back.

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

Everyone is signed out, and notices have to be turned on again on each device. The database that was there is kept beside it: delete it when you no longer need it. The copies are gzip files encrypted with [age](https://age-encryption.org), so `age -d` and `gunzip` open them without the app.

## Updating

Take a copy first: the database changes by itself when the new version starts, and an older one does not open it.

```sh
docker compose exec app node scripts/backup.ts   # with BACKUP_DIR and BACKUP_KEY
git pull && docker compose up -d --build
```
