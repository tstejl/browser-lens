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
- `src/i18n/`: the UI's text in every language, and which language to show.
- `src/ui/`: shared components and `theme.css`, the only place colors are defined.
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
bun run build          # writes dist/extension, a debug build; load it unpacked
bun run build:release  # writes dist/release, without the debug panel
bun run format         # bun fmt, fixes formatting
bun run lint:fix
bun run seeded --shots test-results/shots   # synthetic history, screenshots of every view
bun run seeded --shots <folder> --language ja   # the same, in one of the UI languages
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

## Looking at the UI

Check UI changes in a real browser before handing them over, with history that looks like a
real user's rather than a near-empty test profile. `bun run seeded` builds the extension and
fills a fresh profile (`dist/seeded-profile`) in two layers:

- **Live**: Chrome visits redirect chains (sign-in, link shortener, mail click tracker, ad
  click, 12 hops, a client redirect) served by a local fixture server, with the extension
  installed, so the Ledger records them as in real browsing. `--host-resolver-rules` sends
  every host to that server, so the addresses can be realistic.
- **Backdated**: three weeks of synthetic history (`e2e/support/synthetic-history.ts`)
  written straight into the profile's `History` SQLite file: tracker parameters, long
  sign-in hops, embedded frames, CJK, RTL and emoji titles, no title, an empty day, a day with
  one page, visits either side of midnight, a 400-visit reload loop. The Ledger never saw
  these, as with history from before installing; Deep Scan finds their hops.

Then:

- `--shots <folder>` screenshots every view in light and dark at 1280 and 800 px wide,
  including Deep Scan with a copy of the History file loaded (`dist/seeded-profile-History`).
  Read the PNGs and compare them with what the change should look like.
- `--headed` opens a visible browser on the profile, for a person to click around.
- For a specific interaction (hover, a menu, a delete preview), write a throwaway Playwright
  script with `launchExtension` from `e2e/support/browser.ts` on the seeded profile and take
  your own screenshots. Pass `hostsToPort` only if the pages it opens must load.

Rules for synthetic history:

- Write the History file only while Chrome is closed: Chromium holds it with an exclusive lock
  and overwrites it. Launch the profile once first so Chromium creates the schema
  (`writeHistoryFile` writes only the columns every recent schema has).
- Use `.test`, `.example` or `example.com/org` hosts. Never `.dev` or `.app`: those top-level
  domains are on Chrome's HSTS preload list, so http fixture pages fail to load.
- Keep the generator deterministic and add new worst cases there, so screenshots stay
  comparable. `test/synthetic-history.test.ts` checks that its transition bits read back as
  hidden or visible the way Deep Scan reads them.

`e2e/seeded.e2e.ts` runs the same seeding in CI: regression checks on that history, and a
layout check that no view scrolls sideways or logs an error. CI keeps no screenshots; they
belong in the pull request.

### Screenshots in pull requests

A pull request that changes how a page looks shows before and after screenshots in its
description, taken with `bun run seeded --shots` so they contain only synthetic history. Never
use a screenshot of a real profile: the repository is public.

1. Take the "after" set on the branch: `bun run seeded --shots /tmp/shots/after`. Take the
   "before" set from `main` in a worktree:
   `git worktree add /tmp/before origin/main && cd /tmp/before && bun install --frozen-lockfile && bun run seeded --shots /tmp/shots/before`.
2. Pick the views the change affects, usually light at 1280 and one narrow or dark variant.
   Look at every picture before posting it.
3. Copy them to `.pr-screenshots/<pr-number>/` on the branch (`before-<name>.png`,
   `after-<name>.png`), commit and push. Note that commit's SHA.
4. Delete the folder in a second commit and push it straight after, so the merge never
   contains the images. `test/pr-screenshots.test.ts` fails while the folder exists, so CI
   is green only once it is gone; push both commits together so CI runs once.
5. Embed the pictures in the description by that SHA, for example in a two-column table:
   `![before](https://raw.githubusercontent.com/tstejl/browser-lens/<sha>/.pr-screenshots/<n>/before-history.png)`.
   The commit stays reachable through the pull request after the branch is deleted, so the
   links keep working; nothing extra is stored on `main` or on another branch.

## Debug panel

Debug builds (`bun run build`, every test) have a Debug panel, opened from Settings: a floating
panel that stays open across views and reloads, for tuning looks and trying features on the real
pages. Its code is in `src/debug/`, and its first section tunes the glass of the floating bar.

- Try experiments there first, with live controls, instead of rebuilding for each value. Add a
  section to `SECTIONS` in `src/debug/panel.tsx`; its values live in localStorage
  (`src/debug/store.ts`) and need a Reset to the shipped defaults.
- Everything that reaches it sits behind `if (BL_DEBUG)` (`src/vite-env.d.ts`), so a release
  build (`bun run build:release`) leaves it out. `e2e/debug.e2e.ts` checks the release output.
- Once a value is chosen, move it into `src/ui/theme.css` or the code; the panel only overrides.
- Its text is translated like any other UI text.

## Solid 2

The UI uses Solid 2 (`solid-js` 2.x, `@solidjs/web`, `@solidjs/vite-plugin`). Its API differs from
Solid 1.x, and most examples online are for 1.x. Read `node_modules/solid-js/CHEATSHEET.md` before
writing components. For example: there is no `createResource` (use an async `createMemo` under a
`<Loading>` boundary), and DOM APIs such as `render` come from `@solidjs/web`, not `solid-js/web`.

## UI and design

Read [docs/design-system.md](docs/design-system.md) before building or changing UI.

- Colors come only from the tokens in `src/ui/theme.css`: Tailwind classes such as `text-muted`
  or `bg-surface`, or `var(--bl-*)` in CSS. The default Tailwind palette is removed.
- No raw colors, no Tailwind arbitrary values (`p-[13px]`), and no middle dots or bullets joining
  facts on one line. `scripts/design-lint.ts` checks all three. Its `LEGACY` list
  is empty now and must stay so.
- Muted by default: color on small icons only, red only for deleting.
- Labels and buttons never truncate or end in an ellipsis. Only URLs shorten, in the middle.
  Page titles in lists keep to one line and fade out (`.fade-line`), with the full title on hover.
- Contrast is tested in light and dark (`test/theme-contrast.test.ts`). New tokens must pass it.
- Animate with the `--bl-duration-*` tokens, which drop to 0 under reduced motion.

## Wording

Use the same word for the same thing everywhere in the UI. Code names may differ (a redirect is a
`hop` in code, a site is a `domain` or `host`), but text a user reads follows this list.

- **select**: what a user does to a checkbox or row; the control is a **checkbox**. Never "tick"
  or "check".
- **page**: a row of normal history. Not "entry" or "visit".
- **redirect**: a page the browser passed through on the way to another one (a hop in code).
- **embedded page**: a page loaded inside another page.
- **hidden entry**: anything the browser leaves out of its history list (redirects, embedded
  pages, search keywords). Only the Hidden entries view uses "entry".
- **normal history**: what the browser's own history list shows. Not "ordinary" or "visible".
- **site**: a host and its subdomains (the Sites view, `site:` search). Not "domain".
- **regex**: a JavaScript regular expression (the `re:` search, keep-list Regex rules).
- **keep list**, **kept**: the rules that bulk selection and cleanup skip.
- **delete** takes something out of browser history; **remove** takes a rule off a list;
  **clear** empties a selection or a search box. **Cleanup** is deleting done automatically, and
  its rules are **cleanup rules**.
- **the browser**, not "Chromium", in UI text. **Choose** a file, not "pick".
- Tooltips and help name buttons and views by their on-screen labels.
- US spelling (color, center, behavior) in UI text, code, comments and docs.

## Languages

The UI is in English, Japanese, Spanish, Simplified Chinese and Traditional Chinese. "Language" in
Settings chooses one; "System" takes the first of the browser's languages that has a translation,
and English otherwise.

- No UI text in components. Every text is a message in `src/i18n/en.ts`, read with `t()`
  (`t().bar.delete`). `scripts/design-lint.ts` rejects English written into a `.tsx` file.
- Every catalog has the type of `en.ts`, so a message added there fails the typecheck until all
  five languages have it. Add them in the same change.
- A message with a number or a name in it is a function that returns the whole sentence. Never
  join translated words in a component: word order and plurals differ between languages.
- Pure code returns what happened (`{ kind: "duplicate", site }`), not a sentence; the view words
  it.
- Read `t()` inside JSX, a memo or a function, never into a module constant, so the text follows
  the language setting.
- Dates and times come from `fmt()`. "System" writes dates in the UI language, but takes the clock
  and the week start from the browser's own language.
- Spanish text runs about a third longer than English. Give buttons a minimum width, not a fixed one;
  `e2e/languages.e2e.ts` checks every view for text that spills out or is left in English.
- Start from the term Chrome's own translation uses, unless the table below says otherwise.
- The delete popup says what the selection includes ("Includes 3 kept pages"). "3 are kept" reads as
  "3 will be spared" in every language. Each line under the title is one short fact.
- `src/i18n/_locales/` holds only what the browser itself shows: the extension's description and
  the toolbar button's tooltip. Chrome's own `chrome.i18n` can't switch language at runtime.

The vocabulary, one word per idea as in English:

| English           | Japanese       | Spanish            | Simplified Chinese | Traditional Chinese |
| ----------------- | -------------- | ------------------ | ------------------ | ------------------- |
| page              | ページ         | página             | 网页               | 網頁                |
| redirect          | リダイレクト   | redirección        | 重定向             | 重新導向            |
| embedded          | 埋め込み       | incrustada         | 嵌入               | 內嵌                |
| hidden entry      | 非表示の項目   | entrada oculta     | 隐藏的条目         | 隱藏的項目          |
| normal history    | 通常の履歴     | historial normal   | 普通历史记录       | 一般歷史記錄        |
| site              | サイト         | sitio              | 网站               | 網站                |
| session           | セッション     | sesión             | 会话               | 工作階段            |
| tracker           | トラッカー     | rastreador         | 跟踪器             | 追蹤器              |
| regex             | 正規表現       | regex              | 正则表达式         | 正規表示式          |
| keep list         | 保持リスト     | páginas protegidas | 保留列表           | 保留清單            |
| select            | 選択           | seleccionar        | 选择               | 選取                |
| delete            | 削除           | borrar             | 删除               | 刪除                |
| remove (rule)     | 外す           | quitar             | 移除               | 移除                |
| clear (selection) | 選択解除       | deseleccionar      | 取消选择           | 取消選取            |
| cleanup           | クリーンアップ | limpieza           | 清理               | 清理                |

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
