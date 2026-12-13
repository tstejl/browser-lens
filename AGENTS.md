# Agent guide

Instructions for coding agents (and humans) working in this repository. Read this before changing
code. Product background and the reasons behind the design are in [docs/DESIGN.md](docs/DESIGN.md);
UI rules are in [docs/design-system.md](docs/design-system.md).

## What this is

A Manifest V3 extension for Chromium browsers (Chrome, Brave, Edge, Dia). Firefox is out of scope.
It records the hidden hops Chromium leaves in history (redirects, sign-in chains, embedded pages),
shows them, and deletes them so address-bar autocomplete stays clean.

- `src/background.ts`: service worker. Starts the Ledger and the cascade.
- `src/ledger/`: chain tracker (webNavigation, webRequest) and the Dexie database.
- `src/cascade/`: removes a page's hidden hops after the page itself is deleted.
- `src/deletion/`: the guard and the single function that deletes from history.
- `src/deep-scan/`: reads a copy of the browser's History SQLite file with sql.js.
- `src/retention/`: optional automatic cleanup rules, off by default.
- `src/history/`: the extension's page (Solid 2). It replaces chrome://history and holds every
  view, settings included; the view and search live in the address hash (`route.ts`).
- `src/options/`: only redirects the browser's Options entry to the settings view.
- `src/ui/`: shared components and `theme.css`, the only place colours are defined.
- `test/`: unit tests (`bun test`). `e2e/`: Playwright tests that load the built extension.
- `spike/`, `prototype/`: throwaway experiments. Not linted, not built. Do not extend them.

## Commands

Bun is the toolchain (version in `.bun-version`). Use `bun`, never npm, pnpm or yarn.

```sh
bun install --frozen-lockfile
bun run check          # format check, oxlint (type-aware), typecheck, design lint, knip
bun run test           # unit tests with per-file coverage thresholds
bun run test:e2e       # builds the extension and runs it in Chromium
bun run test:mutation  # Stryker on the deletion core (slow)
bun run build          # writes dist/extension; load it unpacked
bun run format         # bun fmt, fixes formatting
bun run lint:fix
```

- The typecheck script is `bun check --no-script`. TypeScript 7 has no JS API, so Stryker uses
  its command runner rather than the TypeScript checker.
- Bun 1.4.4 has no `bun lint`. Linting is oxlint, with oxlint-tsgolint for type-aware rules.
- Local e2e against an installed Chrome: `CHROME_PATH=/usr/bin/google-chrome bun run test:e2e`.
  Without `CHROME_PATH` the tests use Playwright's bundled Chromium.
- CI runs three jobs: `check` (check, test, build), `e2e` and `mutation`. All must pass.

## TypeScript

- Strict mode plus `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess` and
  `noPropertyAccessFromIndexSignature`. Do not loosen `tsconfig.json`.
- `any` is banned, and so are the `no-unsafe-*` escapes. Use `unknown` and narrow it.
- Validate every untyped input (chrome.storage, runtime messages, IndexedDB rows written by older
  versions, parsed files) with a Valibot schema before using it.
- No floating promises: await or handle them. In event handlers, `() => void save()` is the
  accepted form.
- Fix lint and type errors rather than suppressing them. Unused disable comments fail the lint.

## Deleting history: the safety rules

Deleting the wrong thing is the worst bug this project can have. These rules are enforced by tests.

- Every removal from browser history goes through `deleteFromHistory` in
  `src/deletion/delete-from-history.ts`. `test/deletion-choke-point.test.ts` fails if any other
  file calls `chrome.history.delete*`. Never use `deleteAll` or `deleteRange`.
- `deleteFromHistory` runs the guard (`src/deletion/guard.ts`) first. The guard refuses
  malformed URLs; keep-list URLs unless the user picked them; and, for automatic deletions
  (`cascade-hop`, `retention`), URLs that still have visible visits. Never add a path around it,
  and give every new caller a `DeletionKind`.
- Keep deletion decisions in pure planning functions (`cascade/plan.ts`, `retention/plan.ts`,
  `history/bulk.ts`, `history/selection.ts`) that return what to delete; the caller hands the
  result to `deleteFromHistory`. Pure functions can be covered by property tests
  (`test/deletion-safety.property.test.ts`, fast-check) and by mutation testing.
- New deletion logic gets property tests and is added to `mutate` in `stryker.config.json`.
- There is no undo. `chrome.history.addUrl` cannot restore a visit's title, time or type, so
  safety comes from preview, confirmation, the guard and the log.

## Tests

- Unit tests live in `test/` and use `bun:test`. Coverage is enforced per file at 95% of lines
  and functions, for every file a test imports (`bunfig.toml`). Browser-only code is covered by
  e2e; keep pure logic out of UI files so it can be unit tested.
- e2e tests (`e2e/*.e2e.ts`) build the extension and drive it through a Playwright persistent
  context. The cascade runs asynchronously after `history.onVisitRemoved`, so a check that follows
  a deletion must wait for the result (`locator.waitFor`, or poll the service worker), never read
  once.
- Never skip, disable or weaken a test or threshold to get a green run.
- `knip` fails on unused files, exports and dependencies. Delete dead code instead of exporting it.

## Solid 2

The UI uses Solid 2 (`solid-js` 2.x, `@solidjs/web`, `@solidjs/vite-plugin`). Its API differs from
Solid 1.x, and most examples online are for 1.x. Read `node_modules/solid-js/CHEATSHEET.md` before
writing components. For example: there is no `createResource` (use an async `createMemo` under a
`<Loading>` boundary), and DOM APIs such as `render` come from `@solidjs/web`, not `solid-js/web`.

## UI and design

Read [docs/design-system.md](docs/design-system.md) before building or changing UI.

- Colours come only from the tokens in `src/ui/theme.css`: Tailwind classes such as `text-muted`
  or `bg-surface`, or `var(--bl-*)` in CSS. The default Tailwind palette is removed.
- No raw colours, no Tailwind arbitrary values (`p-[13px]`), and no middle dots or bullets joining
  facts on one line. `scripts/design-lint.ts` checks all three. Its `LEGACY` list
  is empty now and must stay so.
- Muted by default: colour on small icons only, red only for deleting.
- Labels and buttons never truncate or end in an ellipsis. Only URLs shorten, in the middle.
- Contrast is tested in light and dark (`test/theme-contrast.test.ts`). New tokens must pass it.
- Animate with the `--bl-duration-*` tokens, which drop to 0 under reduced motion.

## Skills

Project skills live in `.claude/skills/` (see its README). `learn-taste` records design corrections
as rules or lint checks; `break-ui` tests pages against worst-case history data.

## Pull requests

- `main` is protected. Work on a branch and open a pull request.
- The repository is public. Never put private links (claude.ai sessions, projects, artifacts),
  private screenshots or personal data in commits, PR text, comments or files.
- Write the PR description as standalone technical writing for a reader who was not part of any
  conversation about it: what the PR adds, how things worked before, what changed and why. Define
  terms a newcomer would not know (guard, cascade, mutation score). No notes addressed to a
  reviewer and no references to a chat.
- The test plan lists what was actually verified: commands run and what they showed, manual steps
  in a browser. "CI passes" is not a test plan.
- Do not request a review from Copilot.
