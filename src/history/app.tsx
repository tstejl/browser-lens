import { createMemo, createSignal, For, Loading, onSettled, Show } from "solid-js";
import { cascadeLookups } from "../cascade/lookups";
import { deleteFromHistory } from "../deletion/delete-from-history";
import { parseKeepList } from "../keep-list";
import type { Hop } from "../ledger/chain-tracker";
import { chainsEndingAt, openLedger } from "../ledger/ledger-db";
import { loadSettings } from "../settings";
import { describePreview, previewDeletion, type DeletionPreview } from "./deletion";
import { matches, parseQuery, toEntry, type HistoryEntry } from "./query";
import { DeepScanView } from "./deep-scan-view";
import { clickItem, EMPTY_SELECTION, toggleAll, type Selection } from "./selection";
import { groupByDay, groupByHour } from "./timeline";
import { bulkSelectable, keepStatus, type KeepStatus } from "./bulk";
import { hostOf, summarizeDomains } from "./domains";
import { describeSession, groupSessions } from "./sessions";
import { trackerParams } from "./trackers";

const db = openLedger();
const DAY = 24 * 60 * 60 * 1000;
const RANGES = [
  { label: "Last 7 days", days: 7 },
  { label: "Last 30 days", days: 30 },
  { label: "Last 90 days", days: 90 },
  { label: "All time", days: 0 }
] as const;
const PAGE_SIZE = 300;

async function loadHistory(days: number): Promise<HistoryEntry[]> {
  const items = await chrome.history.search({
    text: "",
    startTime: days === 0 ? 0 : Date.now() - days * DAY,
    maxResults: 100_000
  });
  return items.flatMap((item) => {
    const entry = toEntry(item);
    return entry === null ? [] : [entry];
  });
}

async function loadHops(urls: readonly string[]): Promise<Map<string, Hop[]>> {
  const byFinal = new Map<string, Hop[]>();
  if (urls.length === 0) return byFinal;
  for (const chain of await chainsEndingAt(db, urls)) {
    const hops = byFinal.get(chain.finalUrl) ?? [];
    for (const hop of chain.hops) {
      if (!hops.some((known) => known.url === hop.url)) hops.push(hop);
    }
    byFinal.set(chain.finalUrl, hops);
  }
  return byFinal;
}

function formatDay(key: string): string {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(year ?? 0, (month ?? 1) - 1, day ?? 1);
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  });
}

function formatHour(hour: number): string {
  return new Date(2000, 0, 1, hour).toLocaleTimeString(undefined, { hour: "numeric" });
}

function formatTime(time: number): string {
  return new Date(time).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function EntryRow(props: {
  entry: HistoryEntry;
  hops: readonly Hop[];
  selected: boolean;
  keep: KeepStatus;
  onToggle: (url: string, shift: boolean) => void;
}) {
  const trackers = createMemo(() => trackerParams(props.entry.url));
  const [open, setOpen] = createSignal(false);
  return (
    <li class="entry">
      <div class="row">
        <input
          type="checkbox"
          aria-label="Select"
          checked={props.selected}
          onClick={(event) => props.onToggle(props.entry.url, event.shiftKey)}
        />
        <span class="time">{formatTime(props.entry.lastVisitTime)}</span>
        <div>
          <div class="title">
            <a href={props.entry.url} target="_blank" rel="noreferrer">
              {props.entry.title === "" ? props.entry.url : props.entry.title}
            </a>
          </div>
          <div class="url">{props.entry.url}</div>
        </div>
        <span class="badges">
          <Show when={props.keep !== "not-kept"}>
            <span class="badge" title="Matches your keep list">
              keep list
            </span>
          </Show>
          <Show when={trackers().length > 0}>
            <span class="badge tracker" title={trackers().join(", ")}>
              tracker
            </span>
          </Show>
          <Show when={props.hops.length > 0}>
            <button type="button" class="hops" onClick={() => setOpen((value) => !value)}>
              {props.hops.length} hidden hop{props.hops.length === 1 ? "" : "s"}
            </button>
          </Show>
        </span>
      </div>
      <Show when={open() && props.hops.length > 0}>
        <ul class="hop-list">
          <For each={props.hops}>
            {(hop) => (
              <li>
                <span class="kind">{hop.kind}</span>
                {hop.url}
              </li>
            )}
          </For>
        </ul>
      </Show>
    </li>
  );
}

export function HistoryApp() {
  const [query, setQuery] = createSignal("");
  const [days, setDays] = createSignal<number>(7);
  const [version, setVersion] = createSignal(0);
  const [limit, setLimit] = createSignal(PAGE_SIZE);
  const [tab, setTab] = createSignal<"history" | "sessions" | "domains" | "hidden">("history");
  const [selection, setSelection] = createSignal<Selection>(EMPTY_SELECTION);
  const selected = (): ReadonlySet<string> => selection().selected;
  const [preview, setPreview] = createSignal<DeletionPreview | null>(null);
  const [busy, setBusy] = createSignal(false);

  const parsed = createMemo(() => parseQuery(query()));
  const entries = createMemo(() => {
    version();
    return loadHistory(days());
  });
  const filtered = createMemo(() => {
    const result = parsed();
    if (!result.ok) return [];
    return entries().filter((entry) => matches(entry, result.terms));
  });
  const shown = createMemo(() => filtered().slice(0, limit()));
  const hops = createMemo(() => {
    version();
    return loadHops(shown().map((entry) => entry.url));
  });
  const groups = createMemo(() => groupByDay(shown()));
  const rules = createMemo(async () => {
    version();
    return parseKeepList((await loadSettings()).keepList).rules;
  });

  onSettled(() => {
    // Refresh when anything (this page, chrome://history, the cascade) removes history.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onRemoved = (): void => {
      clearTimeout(timer);
      timer = setTimeout(() => setVersion((value) => value + 1), 300);
    };
    chrome.history.onVisitRemoved.addListener(onRemoved);
    return () => {
      clearTimeout(timer);
      chrome.history.onVisitRemoved.removeListener(onRemoved);
    };
  });

  const order = createMemo(() => groups().flatMap((group) => group.entries.map((e) => e.url)));
  const toggle = (url: string, shift: boolean): void => {
    setSelection(clickItem(order(), selection(), url, shift));
  };

  const chains = createMemo(async () => {
    version();
    return db.chains.toArray();
  });

  const sessions = createMemo(() => {
    const hopsByFinal = new Map<string, number>();
    for (const chain of chains()) {
      hopsByFinal.set(chain.finalUrl, (hopsByFinal.get(chain.finalUrl) ?? 0) + chain.hops.length);
    }
    return groupSessions(entries()).map((session) => ({
      session,
      label: describeSession(session),
      hiddenHops: session.entries.reduce((sum, page) => sum + (hopsByFinal.get(page.url) ?? 0), 0)
    }));
  });

  const domains = createMemo(() => {
    const hopsByHost = new Map<string, number>();
    for (const chain of chains()) {
      const host = hostOf(chain.finalUrl);
      hopsByHost.set(host, (hopsByHost.get(host) ?? 0) + chain.hops.length);
    }
    return summarizeDomains(entries(), hopsByHost);
  });

  /** Shows the domain's pages and opens the delete preview for all of them. */
  /** Selects the session's pages and opens the delete preview for them. */
  const deleteSession = async (urls: readonly string[]): Promise<void> => {
    setSelection({ selected: new Set(urls), anchor: null });
    setTab("history");
    await askDelete(urls);
  };

  const deleteDomain = async (host: string): Promise<void> => {
    const urls = entries()
      .filter((entry) => hostOf(entry.url) === host)
      .map((entry) => entry.url);
    setQuery(`site:${host}`);
    setLimit(PAGE_SIZE);
    setSelection({ selected: new Set(urls), anchor: null });
    setTab("history");
    await askDelete(urls);
  };

  const askDelete = async (urls?: readonly string[]): Promise<void> => {
    const pages = urls === undefined ? [...selected()] : [...urls];
    if (pages.length === 0) return;
    setBusy(true);
    try {
      const settings = await loadSettings();
      const keepRules = parseKeepList(settings.keepList).rules;
      setPreview(
        await previewDeletion(pages, cascadeLookups(db, keepRules), settings.cascadeEnabled)
      );
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async (): Promise<void> => {
    const current = preview();
    if (current === null) return;
    setBusy(true);
    try {
      const settings = await loadSettings();
      const keepRules = parseKeepList(settings.keepList).rules;
      // The service worker sees these removals and cascades to the hidden hops.
      await deleteFromHistory(current.pages, "user-selected", cascadeLookups(db, keepRules));
      setSelection(EMPTY_SELECTION);
      setPreview(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <nav class="tabs">
        <button
          type="button"
          id="tab-history"
          aria-pressed={tab() === "history" ? "true" : "false"}
          onClick={() => setTab("history")}
        >
          History
        </button>
        <button
          type="button"
          id="tab-sessions"
          aria-pressed={tab() === "sessions" ? "true" : "false"}
          onClick={() => setTab("sessions")}
        >
          Sessions
        </button>
        <button
          type="button"
          id="tab-domains"
          aria-pressed={tab() === "domains" ? "true" : "false"}
          onClick={() => setTab("domains")}
        >
          Domains
        </button>
        <button
          type="button"
          id="tab-hidden"
          aria-pressed={tab() === "hidden" ? "true" : "false"}
          onClick={() => setTab("hidden")}
        >
          Hidden entries (Deep Scan)
        </button>
      </nav>
      <Show when={tab() === "sessions"}>
        <Loading fallback={<p class="muted">Loading sessions…</p>}>
          <p class="muted">
            Pages of one site visited within 30 minutes of each other form a session.
          </p>
          <table class="domains" id="sessions">
            <thead>
              <tr>
                <th>Session</th>
                <th>Pages</th>
                <th>Hidden hops</th>
                <th>When</th>
                <th />
              </tr>
            </thead>
            <tbody>
              <For each={sessions()}>
                {(item) => (
                  <tr>
                    <td class="host" title={item.session.entries.map((e) => e.url).join("\n")}>
                      {item.label}
                    </td>
                    <td>{item.session.entries.length}</td>
                    <td>{item.hiddenHops}</td>
                    <td class="muted">
                      {new Date(item.session.start).toLocaleString()} –{" "}
                      {new Date(item.session.end).toLocaleTimeString()}
                    </td>
                    <td>
                      <button
                        type="button"
                        class="delete-session"
                        onClick={() => void deleteSession(item.session.entries.map((e) => e.url))}
                      >
                        Delete…
                      </button>
                    </td>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </Loading>
      </Show>
      <Show when={tab() === "domains"}>
        <Loading fallback={<p class="muted">Loading domains…</p>}>
          <table class="domains" id="domains">
            <thead>
              <tr>
                <th>Domain</th>
                <th>Pages</th>
                <th>Hidden hops</th>
                <th>Last visit</th>
                <th />
              </tr>
            </thead>
            <tbody>
              <For each={domains()}>
                {(domain) => (
                  <tr>
                    <td class="host">{domain.host}</td>
                    <td>{domain.pages}</td>
                    <td>{domain.hiddenHops}</td>
                    <td class="muted">{new Date(domain.lastVisit).toLocaleString()}</td>
                    <td>
                      <button
                        type="button"
                        class="show-domain"
                        onClick={() => {
                          setQuery(`site:${domain.host}`);
                          setLimit(PAGE_SIZE);
                          setTab("history");
                        }}
                      >
                        Show
                      </button>{" "}
                      <button
                        type="button"
                        class="delete-domain"
                        onClick={() => void deleteDomain(domain.host)}
                      >
                        Delete…
                      </button>
                    </td>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </Loading>
      </Show>
      <Show when={tab() === "hidden"}>
        <DeepScanView />
      </Show>
      <Show when={tab() === "history"}>
        <header>
          <h1>History</h1>
          <input
            id="search"
            type="search"
            placeholder="Search: words, site:example.com, re:pattern"
            value={query()}
            onInput={(event) => {
              setQuery(event.currentTarget.value);
              setLimit(PAGE_SIZE);
            }}
          />
          <select
            id="range"
            aria-label="Time range"
            onChange={(event) => setDays(Number(event.currentTarget.value))}
          >
            <For each={RANGES}>
              {(range) => (
                <option value={String(range.days)} selected={range.days === days()}>
                  {range.label}
                </option>
              )}
            </For>
          </select>
          <button
            type="button"
            id="select-all"
            onClick={() => setSelection(toggleAll(selection(), order()))}
          >
            Select all shown
          </button>
          <button
            type="button"
            id="delete"
            disabled={selected().size === 0 || busy()}
            onClick={() => void askDelete()}
          >
            Delete selected ({selected().size})
          </button>
        </header>

        <Show when={!parsed().ok}>
          <p class="error">{parsed().ok ? "" : "Invalid regex in search"}</p>
        </Show>

        <Show when={preview()}>
          {(current) => (
            <section class="preview" id="preview">
              <p>
                <strong>{describePreview(current())}</strong>
              </p>
              <Show when={current().hops.length > 0}>
                <ul>
                  <For each={current().hops}>{(url) => <li>{url}</li>}</For>
                </ul>
              </Show>
              <Show when={current().keptHops.length > 0}>
                <p class="muted">Kept:</p>
                <ul>
                  <For each={current().keptHops}>
                    {(hop) => (
                      <li>
                        {hop.url} ({hop.reason})
                      </li>
                    )}
                  </For>
                </ul>
              </Show>
              <button
                type="button"
                class="danger"
                id="confirm-delete"
                disabled={busy()}
                onClick={() => void confirmDelete()}
              >
                Delete
              </button>{" "}
              <button type="button" onClick={() => setPreview(null)}>
                Cancel
              </button>
            </section>
          )}
        </Show>

        <Loading fallback={<p class="muted">Loading history…</p>}>
          <p class="muted" id="count">
            {filtered().length} page{filtered().length === 1 ? "" : "s"}
          </p>
          <For each={groups()}>
            {(group) => (
              <section class="day">
                <div class="group-header">
                  <h2>{formatDay(group.key)}</h2>
                  <button
                    type="button"
                    class="select-group"
                    title="Selects everything except clean keep-list pages"
                    onClick={() =>
                      setSelection(toggleAll(selection(), bulkSelectable(group.entries, rules())))
                    }
                  >
                    Select day
                  </button>
                </div>
                <For each={groupByHour(group.entries)}>
                  {(hourGroup) => (
                    <>
                      <div class="group-header hour">
                        <h3>{formatHour(hourGroup.hour)}</h3>
                        <button
                          type="button"
                          class="select-group"
                          title="Selects everything except clean keep-list pages"
                          onClick={() =>
                            setSelection(
                              toggleAll(selection(), bulkSelectable(hourGroup.entries, rules()))
                            )
                          }
                        >
                          Select hour
                        </button>
                      </div>
                      <ul class="entries">
                        <For each={hourGroup.entries}>
                          {(entry) => (
                            <EntryRow
                              entry={entry}
                              hops={hops().get(entry.url) ?? []}
                              selected={selected().has(entry.url)}
                              keep={keepStatus(entry.url, rules())}
                              onToggle={toggle}
                            />
                          )}
                        </For>
                      </ul>
                    </>
                  )}
                </For>
              </section>
            )}
          </For>
          <Show when={filtered().length > limit()}>
            <button type="button" onClick={() => setLimit((value) => value + PAGE_SIZE)}>
              Show more
            </button>
          </Show>
        </Loading>
      </Show>
    </>
  );
}
