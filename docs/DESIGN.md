# Browser Lens: design doc

**Status:** Draft v0.2 · 2026-12-12
**Target:** Chromium browsers only (Chrome, Edge, Brave, Dia, Arc) via Manifest V3. No Firefox.
**One line:** A history manager that shows *everything* your browser remembers, including the entries Chromium hides, and cleans it up properly.

---

## 1. Problem

Chromium browsers store far more history than they show.

- The history page (`chrome://history`) and every history extension only see visits that Chromium considers *visible*.
- Redirect hops (SSO sign-in chains, tracking redirects, `http→https` bounces, YouTube `&pp=` variants, Amazon store hops) and embedded pages are stored but never listed.
- Those hidden entries still feed **address-bar autocomplete**. Users who regularly clean their history to keep autocomplete tidy find that deleting a page or a domain leaves its redirect hops behind. No existing tool can see them, so none can delete them.

Measured on a real Dia profile (2026-12):

| | Visits | URL length (min / median / max) |
|---|---|---|
| Visible in history UI | 148 | 26 / 29 / 37 |
| Hidden | 108 (42%) | 18 / 63 / 1428 |

The hidden ones were 100 redirect hops and 8 embedded pages, including every Google OAuth step, other sites' sign-in chains, and shopping-site tracking hops. Length is correlated with being hidden but is not the cause (`https://twitch.tv/` is hidden because it redirects).

### Why: Chromium's visibility rule

From `components/history/core/browser/visit_database.cc` (`TransitionIsVisible`), a visit is shown only if **all** of these hold:

1. it has the `PAGE_TRANSITION_CHAIN_END` qualifier (it is the final page of a redirect chain);
2. it is a main-frame navigation (not `AUTO_SUBFRAME` / `MANUAL_SUBFRAME`);
3. its core type is not `KEYWORD_GENERATED`.

The extension API (`chrome.history.search`) goes through the same filtered query, so extensions inherit the blind spot.

### Two kinds of deletion, two outcomes

| How the user deletes | What Chromium removes | Hidden hops left behind? |
|---|---|---|
| Time range (Ctrl+Shift+Del, `history.deleteRange`) | All visits in the window | Expected **no** (to verify, Q2) |
| A page or a domain (`history.deleteUrl` per visible URL) | Only those URLs | **Yes.** This is the core bug Browser Lens fixes |

## 2. Goals and non-goals

**Goals**
1. **See everything.** A history view that shows visible history *plus* the hidden hops, grouped under the page they led to.
2. **Delete properly.** Removing a page, a session or a domain also removes the hops that belong to it ("cascade delete").
3. **Keep list.** Domains, URL prefixes or regexes that no cleanup ever touches.
4. **Cleanup rules.** Optional automatic tidying, e.g. "delete sign-in hops after 1 day" or "keep shopping hops until I delete the product page".
5. **Never block recording.** History keeps working normally (back navigation, revisiting a product page) until the user decides to clean.
6. **Local-only and private.** No network requests, no analytics, no accounts.
7. **Store-ready.** Permissions justified, optional where possible, and it passes Chrome Web Store review.

**Non-goals (v1)**
- Cookie, cache or site-data cleaning (others do this well).
- Editing the history database directly while the browser runs (unsafe; see §7).
- Cross-device history sync of our own.
- Analytics or "time spent" dashboards.

## 3. Prior art and gap

| Tool | Sees hidden entries | Cascade delete | Keep list | Notes |
|---|---|---|---|---|
| Built-in history page | No | No | No | Time-range delete is the only full clean |
| Better History (~100K users) | No | No | Whitelist for auto-clean only | Good UI, regex search, domain blacklist |
| Auto History Wipe | No | No | Cookies only, not history | Bulk wipe by time |
| History Bulk Delete | No | No | No | Search and bulk delete |

Nobody tracks redirect chains, so nobody can clean them. That is Browser Lens's reason to exist.

## 4. How it works

### 4.1 The Ledger (core idea)

Extensions can't *query* hidden visits, but they can *observe* navigations as they happen. Browser Lens records every main-frame redirect chain into its own local store, the **Ledger**, and links each hop to the page the chain ended on.

```
[navigation start] → hop 1 (server 302) → hop 2 (client JS redirect) → final page (committed)
       Ledger chain { id, tabId, startedAt, hops:[{url, kind, at}], finalUrl, finalVisitTime }
```

**Capture sources**

| Signal | API | Gives us |
|---|---|---|
| Server redirects | `webRequest.onBeforeRedirect` (main_frame, observe-only) | `url` → `redirectUrl` |
| Navigation boundaries | `webNavigation.onBeforeNavigate` / `onCommitted` (frameId 0) | start and commit, `transitionQualifiers` (`server_redirect`, `client_redirect`) |
| Client redirects | `onCommitted` with `client_redirect` | the previously committed URL in that tab was a hop |
| History cross-check | `history.onVisited` | confirms the final URL entered history (also tells us whether hops fire here, Q1) |

In-flight chains live in `chrome.storage.session` keyed by `tabId` + `documentId`, so they survive service-worker restarts. Completed chains go to IndexedDB.

**Incognito:** not recorded (incognito visits never reach history anyway). The manifest uses `"incognito": "not_allowed"` or ignores `tab.incognito`.

### 4.2 Cascade delete

When something leaves history, its hops follow it.

```
history.onVisitRemoved({allHistory, urls})
   ├─ allHistory → delete every hop URL in the Ledger, then clear the Ledger
   └─ urls[]     → find chains whose finalUrl ∈ urls
                    → for each hop URL: safety check → history.deleteUrl(hop)
                    → drop those chains from the Ledger
```

**Safety check before deleting a hop URL:**
- Skip it if it matches the **keep list**.
- Skip it if the hop URL also has **visible** visits of its own (`history.search` returns an exact match), e.g. the user also visited that Amazon store page directly. `deleteUrl` removes *all* visits of a URL, so this check matters.
- Skip it if it is still the final URL of *another* live chain.

This works for deletions made **anywhere**: Browser Lens's own UI, `chrome://history`, Better History or any other extension.

### 4.3 Seeing entries from before install ("Deep Scan")

The Ledger only knows chains seen after install. To show and clean the backlog:

1. The user picks their profile's `History` file through a file picker (Browser Lens shows the exact path for the detected browser).
2. The extension parses it **read-only** in the page with `sql.js` (SQLite compiled to WASM).
3. It applies the `TransitionIsVisible` rule to list hidden visits, groups them by chain (`from_visit` links), and shows them in the same UI.
4. Deletions go through `chrome.history.deleteUrl`, i.e. through the browser, live and safely. **We never write the file.**

Open question Q4: can the picker read the file while the browser holds it? On Windows a plain file copy of a running Dia's `History` succeeded, which is promising.

## 5. Features

### 5.1 Views
- **Timeline (default):** visible history by day. Each row can expand to show its hidden hops (badge: "3 hidden hops"). A toggle shows hidden entries inline.
- **Sessions:** groups by browsing session or chain, e.g. "Amazon: Owala bottle, 14 pages, 9 hidden hops". Delete a whole session in one action. This is the "I'm done shopping" flow. *(Done: per-site sessions split at 30-minute gaps, labeled by the most visited page, with hidden-hop counts and "Delete…".)*
- **Domains:** per-domain counts (visible / hidden), last visit, one-click "delete domain incl. hidden".
- **Hidden only:** everything hidden, grouped by kind (sign-in, tracking or marketing redirect, http→https, embedded page) using simple heuristics: known IdP hosts, `utm_`/`ref_`/`visitId` parameters, scheme upgrade.
- **Surfaces:** a full-page app (`history.html`, optionally overriding `chrome://history` as an opt-in setting), a popup for quick actions on the current site, and a side panel where supported.

### 5.2 Search
Keyword, regex, domain filter, date range, and a "hidden only" or "visible only" filter. The list is virtualized for 100K+ entries.

### 5.3 Delete actions
Page · selection · session · domain · time range · "everything hidden". Every action shows a **preview** first ("This removes 12 pages and 31 hidden hops"). **Undo** for 10 seconds: keep the removed items and re-add them via `history.addUrl` (note: re-added visits lose their original transition types; say so in the UI).

### 5.4 Keep list
Rules by domain (incl. subdomains), URL prefix or regex. No "protect typed addresses" rule: a typed address that only exists as a hidden hop is usually a short link that redirected, which is exactly the autocomplete clutter this extension removes (the prototype protected them; the extension dropped that in 2026-12). Also "protect bookmarked URLs" (`bookmarks` permission, optional).

### 5.5 Cleanup rules (optional, off by default)
- Cascade delete on/off (on by default; it's the core value).
- Retention for hidden hops: delete hops older than N hours/days.
- Per-domain retention: e.g. `accounts.google.com` hops after 1 hour.
- Scheduled with `chrome.alarms`. A log of what each run removed.
- *(Done: retention for Ledger hops, `<domain or *> <N><m|h|d>` rules, every 15 min, "Save and run now" in options. A hop goes only if every visit to it, hidden ones included, is older than its rule; keep-list and visible URLs are never touched.)*

### 5.6 Autocomplete hygiene
- Removing URLs via `deleteUrl` drops them from history-backed suggestions.
- Chromium's separate omnibox **Shortcuts** store should follow history deletions (Q3, verify). If it doesn't, document the Shift+Delete workaround in-app.

### 5.7 Export / import
CSV/JSON export of the visible view (+ Ledger), and keep-list import/export.

### 5.8 Target workflow: replace Better History (longer term)

James's daily routine today, in Better History (which overrides `chrome://history`):
1. Open history and pick the current day (or an hour within it).
2. "Delete everything" for that range. Allow-listed domains, URL prefixes and subdomains (5 or 6 of them) survive.
3. Among the survivors, remove the entries that carry tracker parameters and keep the clean URLs.

Browser Lens should make this one flow, and also clean the hidden hops Better History can't see:
- Day picker plus an hour strip; select a whole day or hour.
- "Delete all except keep list" for the selection, with the usual preview of pages and hidden hops.
- Tracker detection (`utm_*`, `fbclid`, `gclid`, `ref_`, `pp=`, Amazon `ref=` paths, …) that flags kept entries carrying tracker parameters, so they can be removed in one step while their clean siblings stay.
- Optional `chrome_url_overrides.history` so the page replaces the built-in history page (opt-in; check Dia support, Q5).

Not urgent (2026-12-12): Deep Scan first; refine the UI toward this later.

### 5.9 Design inputs from testing (2026-12, for the UI phase)

James tested PRs 11–16. Everything works. His notes for the redesign:

- **Sessions:** its usefulness isn't clear yet. Keep it for now and decide later.
- **Domains is good.** But "Delete…" in Domains or Sessions jumps to the History tab. It should stay in that tab, with selection and delete scoped to the chosen domain or session (for example, expand the row, pick pages, delete in place).
- **Deep Scan file picker is clunky.** You have to browse to the profile folder. Options:
  - drag and drop the History file onto the page;
  - paste a path and read it via `file://`. This needs "Allow access to file URLs" for the extension and the `file:///*` host permission, and the browser may hold a lock on the file on Windows. Verify before choosing.
  - show the profile path for the current browser and a copy button, ready for the picker's address bar.

### 5.10 Site icons (favicons), planned

Rows show a letter in a gray square where the site's own icon would help most: icons are read
faster than host names. Chromium lets an extension page read the icons the browser already
stores, without any network request:

- Add the `favicon` permission to the manifest. It is not on the list of permissions that show an install warning; confirm on the first store upload.
- Point an `<img>` at `chrome-extension://<id>/_favicon/?pageUrl=<encoded url>&size=32`
  (build it with `chrome.runtime.getURL("/_favicon/")`). Extension pages need no
  `web_accessible_resources` entry; only content scripts would.
- The browser answers from its own favicon cache. Nothing leaves the device, so the privacy
  promise in §8 still holds.

Design notes:

- Hidden hops (sign-in, redirect and tracker hosts) are rarely cached, and the browser then
  returns its generic globe. Keep the letter square as the fallback for those, and decide in a
  mock whether a page with only the globe shows the globe or the letter.
- Size 16 px in a 24 px square at normal density, `size=32` for sharp pixels on high-DPI
  screens. Lazy-load (`loading="lazy"`) so a 400-row day does not request 400 icons at once.
- Seeded screenshots and e2e have no cached icons, so tests must cover the fallback path.
- Check Dia and Brave: both are Chromium, but the `_favicon` endpoint is not verified there.

Where it fits: the next UI batch after the current layout fixes (rows in History, Domains,
Sessions and Hidden entries), before the screenshot regression tests in §11.1 so the baseline
images include it.

## 6. Architecture

```
┌──────────── service worker ─────────────┐      ┌──────── UI (history.html / popup / side panel) ────────┐
│ CaptureEngine  (webRequest, webNav)     │◀────▶│ Timeline · Sessions · Domains · Hidden · Settings      │
│ Ledger         (IndexedDB via Dexie)    │ msgs │ DeepScan (sql.js WASM, runs in page, read-only)        │
│ Cascade        (history.onVisitRemoved) │      │ Virtualized list, preview/undo dialogs                 │
│ RulesEngine    (chrome.alarms)          │      └────────────────────────────────────────────────────────┘
│ KeepList       (storage.local)          │
└─────────────────────────────────────────┘
```

**Stack (agreed 2026-12-12):** TypeScript in strict mode, no `any` · Bun (package manager, scripts, tests) · SolidJS · Valibot at data boundaries (storage, messages, Deep Scan rows) · Dexie (IndexedDB) · sql.js · Playwright for extension e2e.
Conventions to reuse from `tstejl/github-pr-filter`: its `tsconfig.json` flags, type-aware lint rules (`no-explicit-any`, `no-unsafe-*`, `no-floating-promises`, `switch-exhaustiveness-check`), `bun fmt`, `bun test`, a Bun build script, the Chromium e2e harness (`launchPersistentContext` + `--load-extension`) and the CI layout. Open for M1: `bun lint` vs oxlint + tsgolint (the reference repo uses the latter), how to compile Solid JSX (Vite plugin vs a Bun plugin), and whether Storybook earns its place for UI prototypes in M2.

**Data model (Ledger, IndexedDB)**
```
chains:  { id, tabId, startedAt, committedAt, finalUrl, hops: [{ url, kind: 'server'|'client', at }], source: 'live'|'deepscan' }
hopIndex:{ url → [chainId] }            // fast "is this hop shared?" lookup
log:     { at, action, removedUrls[], rule? }
settings / keepList in storage.local
```

## 7. Why not edit the History file directly?

The prototype (`prototype/clean_history.py`) does this and works, but only with the browser **closed**:
- Chromium holds the database lock and keeps an in-memory URL index for autocomplete, so outside writes are unsafe or get overwritten.
- It touches internal tables (`visits`, `urls`, `segments`, `visited_links`, `clusters_and_visits`, `content_annotations`, `context_annotations`, `keyword_search_terms`, plus `Shortcuts`) whose schema changes between versions.

Browser Lens therefore **reads** the file (Deep Scan) but **deletes only via the extension API**. The prototype stays as a power-user/offline tool and as the reference for the visibility rule and the table list.

## 8. Permissions and store readiness

| Permission | Why | Required? |
|---|---|---|
| `history` | Read, search and delete history | Required |
| `storage`, `unlimitedStorage` | Settings, keep list, Ledger | Required |
| `alarms` | Scheduled cleanup rules | Required |
| `webNavigation` | Chain boundaries, client redirects | Optional (Ledger feature) |
| `webRequest` + host `<all_urls>` | Observe server redirects (observe-only, no blocking) | Optional (Ledger feature), requested at runtime via `optional_host_permissions` |
| `favicon` | Site icons in lists, from the browser's own cache (§5.10) | Required once built |
| `bookmarks` | "Protect bookmarked" | Optional |
| `sidePanel` | Side-panel UI | Optional / where supported |

- The **base install works without host permissions** (better history UI, keep list, time-range and Deep Scan cleanup). Turning on "Track hidden entries" asks for the broad permission with a clear explanation. This should ease review and user trust.
- Privacy policy: no data leaves the device; no remote code; open source (suggested: MIT on GitHub).
- Store listing must explain the hidden-history problem plainly; it's the differentiator.

## 9. Cross-browser notes

| Browser | Expected | Notes |
|---|---|---|
| Chrome / Edge / Brave | Full | Edge and Brave inherit the same history internals |
| Dia | Likely full | Chromium-based; verify `webRequest`, `sidePanel`, `chrome_url_overrides.history` (Q5) |
| Arc | Likely full | Same caveats as Dia |

Profile paths for the Deep Scan file picker hint (Windows):
- Chrome: `%LOCALAPPDATA%\Google\Chrome\User Data\<Profile>\History`
- Brave: `%LOCALAPPDATA%\BraveSoftware\Brave-Browser\User Data\<Profile>\History`
- Dia (MSIX): `%LOCALAPPDATA%\Packages\TheBrowserCompany.Dia_ttt1ap7aakyb4\LocalCache\Local\Dia\User Data\<Profile>\History`

## 10. Open questions (verify in a spike before building)

Spike: `spike/` (plain JS, load unpacked). First results from headless Chrome 158 on a local redirect server, 2026-12-12:
- **Q1 yes:** `history.onVisited` fires for server and client redirect hops.
- **Q2 yes:** `deleteRange` removes hidden visits, and `onVisitRemoved` lists the hidden hop URLs.
- **Q7:** `getVisits(url)` sees hidden visits; `search` does not. Use `getVisits` for "exists", exact `search` match for "has visible visits".
- `deleteUrl` removes a hidden-only URL.
- Watch: right after install, the first navigation's redirect events were missed once.

Real-world run in Brave (Chrome 159, Windows), GitHub sign-out/sign-in with 2FA, 2026-12-12:
- **Q3 yes:** after Better History's "clear", the hidden hop `github.com/sessions/two-factor/mobile?auto=true&redirect=true&...` still showed in the omnibox. `deleteUrl` on it removed the suggestion, and it stayed gone after a full browser restart.
- **The core bug is real:** Better History deletes per visible URL (`onVisitRemoved` with one URL each, `allHistory: false`), so hidden hops (the 2FA redirect, `http://github.com/` → https) survive.
- Ledger capture works on a real site: server hops (307 http→https, 302s) were recorded with tab and final URL. The POST hop (`/session`) never reached history, so the Ledger must not try to delete POST hops.
- Cascade must tolerate `onVisitRemoved` with an empty `urls` list (seen three times; visits removed but URL rows kept) and duplicate `onVisited` events (three for `/login` in the same second).
- **Deep Scan (2026-12-12):** reading the History file with sql.js works in Chrome 158 (Linux, browser running). Chromium commits new visits to the file about every 10 seconds, so the newest visits may be missing from a scan. **Confirmed on Dia (Windows), 2026-12-12:** Deep Scan listed pre-existing Amazon Luna and Amazon shopping redirect hops; deleting them with `deleteUrl` removed them from Dia's address-bar suggestions. This answers Q4 for Dia: the History file can be picked and read while Dia runs.
- Still open: Q5 in Dia (open the spike page there and read the support table); Q4 and Q6 later.


| # | Question | How to test | If no |
|---|---|---|---|
| Q1 | Does `history.onVisited` fire for redirect hops? | Log events during a Google sign-in | Rely on webRequest/webNavigation only (already planned) |
| Q2 | Does `history.deleteRange` remove hidden visits too? | Delete last hour, then Deep Scan | Cascade must also handle range deletes via the Ledger |
| Q3 | Do `deleteUrl` deletions purge omnibox **Shortcuts**? | Select a hop from autocomplete, delete it, check `Shortcuts` DB | Document Shift+Delete, or offer a closed-browser cleanup |
| Q4 | Can a file picker read the live `History` file (Win/macOS)? | Pick it while the browser runs | Offer "copy the file first" instructions or a tiny helper |
| Q5 | Does Dia support `webRequest` observe, `sidePanel`, history page override? | Load a test extension in Dia | Degrade gracefully per feature |
| Q6 | Do re-added visits (`addUrl` for undo) behave acceptably? | Undo a delete, inspect DB | Replace undo with a confirm-only flow |

**Q6 answer (2026-12, Chrome 158):** no. `addUrl` takes only a URL and creates one visible `typed` visit at the current time with no title (typedCount 1). Original times, counts, titles and hidden status are lost, and the URL ranks higher in autocomplete. Undo is therefore not a faithful restore.
| Q7 | Does `history.search` reliably return exact-URL matches for the shared-hop safety check? | Unit + manual test | Use `getVisits(url)` and check for any non-empty result |

## 11. Milestones

| Milestone | Scope | Exit criteria |
|---|---|---|
| **M0 Spike** | Throwaway extension answering Q1–Q7 in Chrome and Dia | Written answers; design updated |
| **M1 Ledger + cascade** | Capture engine, Ledger, cascade on `onVisitRemoved`, keep list, minimal options page | Sign in with Google, delete the site's page in `chrome://history`, and the OAuth hops vanish from autocomplete |
| **M2 History UI** | Timeline, search, hidden-hop expansion, delete with preview and undo | Usable as a daily history manager |
| **M3 Sessions and rules** | Sessions view, domain view, cleanup rules and log | "Done shopping" flow in one click |
| **M4 Deep Scan** | sql.js reader, backlog view, delete via API | Clears pre-install hidden entries without closing the browser |
| **M4.5 Safety and hardening** | See §11.1 | Every item in §11.1 runs in CI and is green |
| **M5 Release** | Polish, i18n (en, ja, es, zh-CN, zh-TW), store assets, privacy policy, e2e tests | Published on the Chrome Web Store (and Edge Add-ons) |

### 11.1 Safety and hardening (before M5)

Deleting history can't be undone, so a green CI run must mean the code is safe to use. This milestone makes the checks strong enough to back that up.

- **Deletion safety properties.** *(Done: test/deletion-safety.property.test.ts.)* Property-based tests (fast-check under `bun test`) on the pure core: `planCascade`, keep-list matching, `bulkSelectable`, selection ranges, Deep Scan hidden-entry collection. The properties tested:
  - Nothing outside the selection is ever planned for deletion.
  - Nothing on the keep list is deleted, unless the user selected it explicitly and it carries a tracker.
  - A hop that has visible visits, or is the final page of another chain, is never deleted.
  - `allHistory` and empty `urls` events behave as documented.
- **One deletion choke point.** *(Done: src/deletion/, enforced by test/deletion-choke-point.test.ts.)* Every `chrome.history.delete*` call goes through one module that re-checks the plan against the keep list and logs it. A lint rule (or a grep check in CI) forbids calling `chrome.history.delete*` anywhere else.
- **e2e safety net.** *(First case done: e2e/history-diff.e2e.ts diffs the real History file around a UI delete and an API delete, with a kept hop and untouched chains.)* Seed a profile with mixed history (visible, hidden, kept, tracked, shared hops), run each delete flow, and diff the whole History DB before and after: exactly the expected rows may disappear. Run these tests against Chrome and Brave.
- **UI regression.** Playwright screenshot tests of the history, domains, Deep Scan and options pages, light and dark, with fixed data and a frozen clock. Add axe accessibility checks.
- **Memory and lifetime.** *(History page done: e2e/stability.e2e.ts checks heap growth over 30 reloads and fails on any error logged by an extension page. Service worker: e2e stops it the way Chrome does when idle and checks that capture and cascade still work after the restart.)*
  - Long-lived pages: open the history page, do N searches, selections and deletes, force GC, and assert that heap size and listener counts stay flat (CDP `HeapProfiler` / `Performance.getMetrics`).
  - Service worker: check that it restarts cleanly mid-chain and that the Ledger stays bounded with retention.
- **Stricter static gate.** *(Partly done: knip in `check`; per-file 95% line/function coverage on every unit-tested file; oxlint bans non-null assertions and unnecessary conditions/assertions, enforces exhaustive switches and strict boolean expressions. Mutation testing: Stryker (command runner) mutates the deletion core in a `mutation` CI job, breaking below 88%. The first run scored 82% and found real gaps: the guard's property tests only checked what it refuses, never what it allows. New reference-model tests lifted it to 93%; most remaining survivors are equivalent mutants.)*
  - Add unused exports and dependencies (knip) and a coverage floor on `src/ledger`, `src/cascade` and `src/deep-scan`.
  - Ban non-null assertions and unchecked casts at boundaries (Valibot-parse everything from storage, IndexedDB and the History file).
  - Try mutation testing on the deletion core, which shows whether the tests would catch a wrong change.
- **Fail loudly.** Turn warnings into errors everywhere. CI fails on console errors in e2e runs.

## 12. Risks

- **Chromium internals change** (transition bits, table names) → Deep Scan reads defensively and is versioned against `meta.version`; the live Ledger uses only public APIs.
- **Broad host permission scares users or reviewers** → keep it optional and explain it.
- **Deleting something the user wanted** → keep list, shared-hop check, preview, undo, action log.
- **Service-worker lifetime** drops in-flight chains → persist to `storage.session` on every event.

## Appendix A: prototype

`prototype/clean_history.py` (Python, stdlib only): dry-run by default, `--apply` backs up then deletes hidden visits from a closed browser's profile, honoring `keep.txt` and protecting typed and bookmarked URLs. Tested on a copy of a Dia profile: 88 hidden visits removed, all 148 visible kept, `PRAGMA integrity_check` ok, no dangling rows.

## Appendix B: transition bits (Chromium)

- Core type = `transition & 0xFF` (0 LINK, 1 TYPED, 3 AUTO_SUBFRAME, 4 MANUAL_SUBFRAME, 10 KEYWORD_GENERATED, …)
- `CHAIN_START = 0x10000000`, `CHAIN_END = 0x20000000`, `CLIENT_REDIRECT = 0x40000000`, `SERVER_REDIRECT = 0x80000000`
