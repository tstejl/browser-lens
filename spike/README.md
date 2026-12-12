# Browser Lens M0 spike

Throwaway extension that answers the open questions in `docs/DESIGN.md` §10.
Plain JavaScript, no build step, no tools needed. Delete it once M0 is done.

It records navigation, redirect and history events into its own local storage.
Nothing leaves your machine. It needs broad permissions (`<all_urls>`), so
remove it when you're done.

## Load it in Dia (or Chrome)

1. Open the extensions page (`chrome://extensions`; in Dia, Settings → Extensions).
2. Turn on **Developer mode**.
3. **Load unpacked** → pick this `spike` folder.
4. Click the extension's toolbar icon to open the spike page.

## Already answered in Chrome 158 (headless, Linux, local test server)

| Q | Result |
|---|---|
| Q1 `onVisited` fires for hops? | **Yes**, for server-redirect hops and client-redirect hops. |
| Q2 `deleteRange` removes hidden visits? | **Yes.** `onVisitRemoved` also lists the hidden hop URLs it removed. |
| Q7 how to look up a hop | `getVisits(url)` **does** see hidden visits. `search` does **not** (it returns visible visits only). So: `getVisits` = "does it exist", exact `search` match = "does it have visible visits". |
| `deleteUrl` on a hidden hop | Removes it (`getVisits` 1 → 0). |

One thing to watch: on the very first run, right after the extension was
installed, the first navigation's redirect events were missing. A second run
with a warm service worker recorded everything. Note whether you see gaps.

## What you need to test in Dia

### Q5: API support
Open the spike page. The top table should say **yes** for history, webRequest,
webNavigation, storage.session. Note what sidePanel says.

### Q1 in real life
1. Sign out of a Google-login site and sign in again (or open a link that
   bounces through a redirect, e.g. `http://twitch.tv`).
2. On the spike page click **Refresh**, then **Probe hop URLs with history API**.
3. Check: are the OAuth hops listed? Does "onVisited fired" say yes?

### Q3: does deleting clear autocomplete? (the most important one)
1. Pick a hop URL from the table that shows up in the **address bar** when you
   type its start (e.g. `accounts.google.com/o/oauth2...`). Write down what
   you typed and what was suggested.
2. Click **use** on that row, then **deleteUrl**.
3. Type the same text in the address bar again. Is the suggestion gone?
4. Quit Dia fully, restart it, and try once more (the shortcut store is cached
   in memory, so a restart is the real test).

### Q2 in real life
1. Do another sign-in, then click **deleteRange: last 15 minutes**.
2. Click **Re-probe hops after delete**. "getVisits" should be 0 for every hop.

## Report back
Paste the top table, the hop table (or a screenshot) and your answers to Q3.
