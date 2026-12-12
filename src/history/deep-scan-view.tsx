import { createMemo, createSignal, For, Show } from "solid-js";
import initSqlJs, { type SqlJsStatic } from "sql.js";
import wasmUrl from "sql.js/dist/sql-wasm-browser.wasm?url";
import type { HiddenEntry } from "../deep-scan/hidden-entries";
import { scanHistoryFile, type ScanResult } from "../deep-scan/read-history";
import { hasVisibleVisits } from "../cascade/lookups";
import { deleteFromHistory } from "../deletion/delete-from-history";
import { isKept, parseKeepList, type KeepRule } from "../keep-list";
import { loadSettings } from "../settings";
import { matches, parseQuery } from "./query";
import { clickItem, EMPTY_SELECTION, toggleAll, type Selection } from "./selection";

const PAGE_SIZE = 500;

const PROFILE_PATHS = [
  ["Chrome", String.raw`%LOCALAPPDATA%\Google\Chrome\User Data\Default\History`],
  ["Edge", String.raw`%LOCALAPPDATA%\Microsoft\Edge\User Data\Default\History`],
  ["Brave", String.raw`%LOCALAPPDATA%\BraveSoftware\Brave-Browser\User Data\Default\History`],
  [
    "Dia",
    String.raw`%LOCALAPPDATA%\Packages\TheBrowserCompany.Dia_ttt1ap7aakyb4\LocalCache\Local\Dia\User Data\Default\History`
  ],
  ["macOS Chrome", "~/Library/Application Support/Google/Chrome/Default/History"]
] as const;

let sqlPromise: Promise<SqlJsStatic> | null = null;
function loadSql(): Promise<SqlJsStatic> {
  sqlPromise ??= initSqlJs({ locateFile: () => wasmUrl });
  return sqlPromise;
}

type Protection = "keep list" | "typed" | "also visible" | null;

function protectionOf(entry: HiddenEntry, rules: readonly KeepRule[]): Protection {
  if (isKept(entry.url, rules)) return "keep list";
  if (entry.typedCount > 0) return "typed";
  if (entry.visibleVisits > 0) return "also visible";
  return null;
}

function formatWhen(time: number): string {
  return time === 0 ? "" : new Date(time).toLocaleString();
}

export function DeepScanView() {
  const [scan, setScan] = createSignal<ScanResult | null>(null);
  const [rules, setRules] = createSignal<readonly KeepRule[]>([]);
  const [error, setError] = createSignal("");
  const [busy, setBusy] = createSignal(false);
  const [query, setQuery] = createSignal("");
  const [limit, setLimit] = createSignal(PAGE_SIZE);
  const [selection, setSelection] = createSignal<Selection>(EMPTY_SELECTION);
  const [removed, setRemoved] = createSignal<ReadonlySet<string>>(new Set());
  const [confirming, setConfirming] = createSignal(false);

  const parsed = createMemo(() => parseQuery(query()));
  const filtered = createMemo(() => {
    const result = scan();
    const q = parsed();
    if (result === null || !q.ok) return [];
    return result.entries.filter((entry) =>
      matches(
        {
          url: entry.url,
          title: entry.title,
          lastVisitTime: entry.lastHiddenVisit,
          visitCount: entry.hiddenVisits,
          typedCount: entry.typedCount
        },
        q.terms
      )
    );
  });
  const shown = createMemo(() => filtered().slice(0, limit()));
  const order = createMemo(() => shown().map((entry) => entry.url));
  /** Rows "select all" may pick: not removed and not protected. */
  const selectable = createMemo(() =>
    shown()
      .filter((entry) => !removed().has(entry.url) && protectionOf(entry, rules()) === null)
      .map((entry) => entry.url)
  );
  const selectedUrls = createMemo(() =>
    [...selection().selected].filter((url) => !removed().has(url))
  );
  const selectedAlsoVisible = createMemo(() => {
    const chosen = new Set(selectedUrls());
    return (scan()?.entries ?? []).filter(
      (entry) => chosen.has(entry.url) && entry.visibleVisits > 0
    ).length;
  });

  const onFile = async (file: File | undefined): Promise<void> => {
    if (file === undefined) return;
    setBusy(true);
    setError("");
    try {
      const [sql, bytes, settings] = await Promise.all([
        loadSql(),
        file.arrayBuffer(),
        loadSettings()
      ]);
      setRules(parseKeepList(settings.keepList).rules);
      setScan(scanHistoryFile(sql, new Uint8Array(bytes)));
      setSelection(EMPTY_SELECTION);
      setRemoved(new Set<string>());
      setLimit(PAGE_SIZE);
    } catch (caught: unknown) {
      setScan(null);
      setError(
        caught instanceof Error
          ? `Couldn't read the file: ${caught.message}`
          : "Couldn't read the file."
      );
    } finally {
      setBusy(false);
    }
  };

  const deleteSelected = async (): Promise<void> => {
    const urls = selectedUrls();
    setBusy(true);
    try {
      const keepRules = rules();
      await deleteFromHistory(urls, "deep-scan", {
        isKept: (url) => isKept(url, keepRules),
        hasVisibleVisits
      });
      const left = await Promise.all(
        urls.map(async (url) => (await chrome.history.getVisits({ url })).length)
      );
      const gone = new Set(removed());
      urls.forEach((url, index) => {
        if (left[index] === 0) gone.add(url);
      });
      setRemoved(gone);
      setSelection(EMPTY_SELECTION);
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="deep-scan">
      <p>
        Chromium hides redirect hops and embedded pages from its history, and no extension API can
        list them. Deep Scan reads your browser's <code>History</code> file (read-only, on this
        device) to find them. Deleting still goes through the browser, so it can stay open.
      </p>
      <details>
        <summary>Where is the History file?</summary>
        <p class="muted">
          In the file picker, paste the path into the file name box. If the file can't be read while
          the browser runs, copy it somewhere else first and pick the copy.
        </p>
        <ul class="paths">
          <For each={PROFILE_PATHS}>
            {(entry) => (
              <li>
                <strong>{entry[0]}:</strong> <code>{entry[1]}</code>
              </li>
            )}
          </For>
        </ul>
        <p class="muted">Other profiles use their folder name instead of Default.</p>
      </details>
      <p>
        <input
          type="file"
          id="history-file"
          disabled={busy()}
          onChange={(event) => void onFile(event.currentTarget.files?.[0])}
        />
      </p>
      <Show when={error() !== ""}>
        <p class="error">{error()}</p>
      </Show>

      <Show when={scan()}>
        {(result) => (
          <>
            <p id="scan-summary">
              <strong>
                {result().entries.length} hidden URL{result().entries.length === 1 ? "" : "s"}
              </strong>{" "}
              <span class="muted">
                in {result().totalVisits} visits
                {result().schemaVersion === null
                  ? ""
                  : ` (History schema ${String(result().schemaVersion)})`}
                . {removed().size} removed so far.
              </span>
            </p>
            <div class="toolbar">
              <input
                id="scan-search"
                type="search"
                placeholder="Search hidden URLs: words, site:example.com, re:pattern"
                value={query()}
                onInput={(event) => {
                  setQuery(event.currentTarget.value);
                  setLimit(PAGE_SIZE);
                }}
              />
              <button
                type="button"
                id="scan-select-all"
                onClick={() => setSelection(toggleAll(selection(), selectable()))}
              >
                Select all shown ({selectable().length})
              </button>
              <button
                type="button"
                id="scan-delete"
                disabled={selectedUrls().length === 0 || busy()}
                onClick={() => setConfirming(true)}
              >
                Delete selected ({selectedUrls().length})
              </button>
            </div>
            <Show when={!parsed().ok}>
              <p class="error">Invalid regex in search</p>
            </Show>
            <Show when={confirming()}>
              <section class="preview" id="scan-preview">
                <p>
                  <strong>
                    This removes {selectedUrls().length} URL
                    {selectedUrls().length === 1 ? "" : "s"} and all their visits.
                  </strong>
                </p>
                <Show when={selectedAlsoVisible() > 0}>
                  <p>
                    {selectedAlsoVisible()} of them also appear in your normal history and will be
                    removed from it too.
                  </p>
                </Show>
                <button
                  type="button"
                  class="danger"
                  id="scan-confirm"
                  disabled={busy()}
                  onClick={() => void deleteSelected()}
                >
                  Delete
                </button>{" "}
                <button type="button" onClick={() => setConfirming(false)}>
                  Cancel
                </button>
              </section>
            </Show>
            <p class="muted">
              Shift-click selects a range. Keep-list matches can't be selected. URLs you typed or
              that also have normal visits are left out of "select all".
            </p>
            <ul class="entries">
              <For each={shown()}>
                {(entry) => (
                  <li class="entry" data-removed={removed().has(entry.url) ? "" : undefined}>
                    <div class="row">
                      <input
                        type="checkbox"
                        aria-label="Select"
                        disabled={
                          removed().has(entry.url) || protectionOf(entry, rules()) === "keep list"
                        }
                        checked={selection().selected.has(entry.url)}
                        onClick={(event) =>
                          setSelection(clickItem(order(), selection(), entry.url, event.shiftKey))
                        }
                      />
                      <span class="time">{formatWhen(entry.lastHiddenVisit)}</span>
                      <div>
                        <div class="url-main">{entry.url}</div>
                        <div class="url">
                          {entry.reasons.join(", ")} · {entry.hiddenVisits} hidden visit
                          {entry.hiddenVisits === 1 ? "" : "s"}
                          {entry.ledTo.length > 0 ? ` · → ${entry.ledTo.join(", ")}` : ""}
                        </div>
                      </div>
                      <span class="badges">
                        <Show when={removed().has(entry.url)}>
                          <span class="badge removed">removed</span>
                        </Show>
                        <Show when={protectionOf(entry, rules())}>
                          {(protection) => <span class="badge">{protection()}</span>}
                        </Show>
                      </span>
                    </div>
                  </li>
                )}
              </For>
            </ul>
            <Show when={filtered().length > limit()}>
              <button type="button" onClick={() => setLimit((value) => value + PAGE_SIZE)}>
                Show more
              </button>
            </Show>
          </>
        )}
      </Show>
    </section>
  );
}
