# Contributing

- Requirements are in `PRD.md` and the design in `design.md`, both in Spanish. For anything that
  changes how the app behaves, open an issue before writing code.
- Use pnpm. Every change passes `pnpm lint`, `pnpm check`, `pnpm test:unit --run` and, after
  `pnpm build`, `pnpm test:e2e`.
- Write tests with the code: a unit test for each rule, and an end-to-end test for each thing a person
  can do. They run in Chrome and Firefox.
- Everything works without JavaScript, with the keyboard and with a screen reader. Forms use `enhance`
  from `src/lib/forms.ts`, which keeps the focus, and say what happened with `Said.svelte`.
- Every visible text is in `src/lib/i18n/es.ts` and `en.ts`. The type of the first one checks the second.
  For another language, add its file there and in `src/lib/server/letters.ts` and `notice-text.ts`.
- Changes to the database are a new entry at the end of `src/lib/server/schema.ts`. Those already there
  are never edited.
- If something new is kept about people, or for a different time, `/privacy`, the export and the erasure
  of the account change with it.
- No telemetry, and no service that tracks.

Contributions are published under the licence of the project, AGPL-3.0.
