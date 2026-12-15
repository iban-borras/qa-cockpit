# Contributing

Thank you for looking. QA Cockpit is small on purpose: a thin layer on
Playwright for suites where several people act at once, and a cockpit to
watch them.

Please open an issue before a pull request that changes what people see:
a new command, a new key in the config, a new panel in the cockpit. A fix
can come straight as a pull request.

Working with a coding agent? Point it at [`AGENTS.md`](AGENTS.md): these
rules, plus how to check a change without a person beside it.

## Running it

Use Node 20 or newer for the package checks. CI runs the browser tests
with Node 24. From the repository root, run

```bash
cd packages/qa-cockpit
node --test
cd ../../examples/two-person-chat/qa
npm ci
npx --no-install playwright install chromium
node --test cockpit.test.mjs lending.test.mjs
npx --no-install qa-cockpit up
npx --no-install qa-cockpit setup chat
npx --no-install qa-cockpit replay chat
npx --no-install qa-cockpit decide chat  # REPLAY
npx --no-install qa-cockpit replay chat --chaos-seed 127 -g T1
npx --no-install qa-cockpit down
```

The first browser test runs both suites on a private copy and prints its
path on failure. The second lends a capture's frames to the live view of a
stand-in cockpit. The manual commands use the example's own ports and reset
its demo data. For a live view, run `npx --no-install qa-cockpit cockpit`
in another terminal in the same folder. Say what you checked in the pull
request.

CI (`.github/workflows/ci.yml`) runs the same on Linux and Windows for
every pull request, and checks that `npm pack` ships what it must and that
`init` scaffolds a project that loads.

## The code

- **Plain JavaScript modules** (`.mjs`), JSDoc where a type helps. No build
  step, and no dependency beyond Node's own modules.
- **The package never imports `@playwright/test`.** Two copies of it in one
  run make Playwright refuse to start, and the project's copy is the one
  that counts: the project hands its `test` over (`cockpitFixtures`), and
  the package reaches the rest with `createRequire` from the project's
  folder (`playwrightOf`).
- **Nothing about one app in the package.** What an app needs goes through
  the config (`src/config.mjs`); if a new need does not fit it, the config
  grows a key, with a default that keeps every existing project working.
- **The cockpit listens on the loopback only**, answers only its own page,
  and serves only its own files and the runs'. It can reset a database and
  start processes: keep it that way.
- **English** in code, comments and docs. The cockpit's words live in
  `src/server/public/i18n/`, a file per language. A new sentence goes in
  English, Catalan and Spanish; the other languages say it in English until
  it is translated (`node packages/qa-cockpit/scripts/i18n-check.mjs` lists
  what each one is missing, and [`docs/translating.md`](docs/translating.md)
  says how agents fill it).
- **Comments say why**, not what: the reason a line is there, the incident
  that taught it, the thing that would break without it.

## Two READMEs

`packages/qa-cockpit/README.md` is what npm shows; `README.md` at the root is
the repository's front page. They say the same, with the paths each one
needs: change both.

## Commits

A conventional title (`feat:`, `fix:`, `docs:`...) and a short body: what
changed and why, in a few lines. The diff says the rest.

## License

By contributing you agree that your work is released under the
[MIT license](LICENSE).
