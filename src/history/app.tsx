import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, Loading, onSettled, Show } from "solid-js";
import { parseKeepList } from "../keep-list";
import type { Hop } from "../ledger/chain-tracker";
import { openLedger } from "../ledger/ledger-db";
import { loadSettings } from "../settings";
import { Icon, type IconName } from "../ui/icons";
import { DeepScanView } from "./deep-scan-view";
import { hostOf, summarizeDomains } from "./domains";
import { HistoryView } from "./history-view";
import { GroupView, type PageGroup } from "./group-view";
import { matches, parseQuery, toEntry, type HistoryEntry } from "./query";
import { describeSession, groupSessions } from "./sessions";

const db = openLedger();

const TABS = ["history", "domains", "sessions", "hidden"] as const;
type Tab = (typeof TABS)[number];
const NAV: readonly { tab: Tab; label: string; icon: IconName }[] = [
  { tab: "history", label: "History", icon: "clock" },
  { tab: "domains", label: "Domains", icon: "globe" },
  { tab: "sessions", label: "Sessions", icon: "layers" },
  { tab: "hidden", label: "Hidden entries", icon: "scan" }
];

/** The tab named in the page address, so a reload stays on the same tab. */
function tabFromHash(): Tab {
  const name = location.hash.slice(1);
  return TABS.find((tab) => tab === name) ?? "history";
}

async function loadHistory(): Promise<HistoryEntry[]> {
  const items = await chrome.history.search({ text: "", startTime: 0, maxResults: 100_000 });
  return items.flatMap((item) => {
    const entry = toEntry(item);
    return entry === null ? [] : [entry];
  });
}

function formatWhen(time: number): string {
  return new Date(time).toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });
}

function formatClock(time: number): string {
  return new Date(time).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });
}

const navItem =
  "flex h-9 items-center gap-2.5 rounded-control px-3 text-muted transition-colors duration-150 ease-out hover:bg-sel hover:text-fg";

export function HistoryApp(): JSX.Element {
  const [tab, setTabRaw] = createSignal<Tab>(tabFromHash());
  const [query, setQuery] = createSignal("");
  const [version, setVersion] = createSignal(0);
  const refresh = (): void => {
    setVersion((value) => value + 1);
  };
  const setTab = (next: Tab): void => {
    history.replaceState(null, "", `#${next}`);
    setTabRaw(next);
  };

  const entries = createMemo(() => {
    version();
    return loadHistory();
  });
  const settings = createMemo(() => {
    version();
    return loadSettings();
  });
  const rules = createMemo(() => parseKeepList(settings().keepList).rules);
  const chains = createMemo(async () => {
    version();
    return db.chains.toArray();
  });

  /** Hidden hops recorded for each page, from the ledger. */
  const hops = createMemo(() => {
    const byFinal = new Map<string, Hop[]>();
    for (const chain of chains()) {
      const known = byFinal.get(chain.finalUrl) ?? [];
      for (const hop of chain.hops) {
        if (!known.some((other) => other.url === hop.url)) known.push(hop);
      }
      byFinal.set(chain.finalUrl, known);
    }
    return byFinal;
  });

  const parsed = createMemo(() => parseQuery(query()));
  const searchQuery = createMemo(() => {
    const result = parsed();
    return result.ok
      ? { ok: true as const, matches: (entry: HistoryEntry) => matches(entry, result.terms) }
      : { ok: false as const };
  });

  const sessions = createMemo((): PageGroup[] => {
    const hopsByFinal = new Map<string, number>();
    for (const chain of chains()) {
      hopsByFinal.set(chain.finalUrl, (hopsByFinal.get(chain.finalUrl) ?? 0) + chain.hops.length);
    }
    return groupSessions(entries()).map((session) => ({
      id: `${session.site} ${String(session.start)}`,
      title: describeSession(session),
      detail: `${formatWhen(session.start)} to ${formatClock(session.end)}`,
      entries: session.entries,
      hiddenHops: session.entries.reduce((sum, page) => sum + (hopsByFinal.get(page.url) ?? 0), 0)
    }));
  });
  const domains = createMemo((): PageGroup[] => {
    const hopsByHost = new Map<string, number>();
    for (const chain of chains()) {
      const host = hostOf(chain.finalUrl);
      hopsByHost.set(host, (hopsByHost.get(host) ?? 0) + chain.hops.length);
    }
    const byHost = new Map<string, HistoryEntry[]>();
    for (const entry of entries()) {
      const host = hostOf(entry.url);
      const list = byHost.get(host);
      if (list === undefined) byHost.set(host, [entry]);
      else list.push(entry);
    }
    return summarizeDomains(entries(), hopsByHost).map((domain) => ({
      id: domain.host,
      title: domain.host,
      detail: `Last visit ${formatWhen(domain.lastVisit)}`,
      entries: byHost.get(domain.host) ?? [],
      hiddenHops: domain.hiddenHops
    }));
  });

  const onHash = (): void => {
    setTabRaw(tabFromHash());
  };
  onSettled(() => {
    // Deleted rows disappear: reload when anything (this page, chrome://history, the cascade)
    // removes history. New visits wait for Refresh.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onRemoved = (): void => {
      clearTimeout(timer);
      timer = setTimeout(refresh, 300);
    };
    chrome.history.onVisitRemoved.addListener(onRemoved);
    window.addEventListener("hashchange", onHash);
    return () => {
      clearTimeout(timer);
      chrome.history.onVisitRemoved.removeListener(onRemoved);
      window.removeEventListener("hashchange", onHash);
    };
  });

  const optionsUrl = chrome.runtime.getURL("options/options.html");

  return (
    <div class="flex min-h-screen bg-bg font-sans text-sm text-fg antialiased">
      <aside class="sticky top-0 flex h-screen w-56 shrink-0 flex-col gap-1 border-r border-border bg-surface px-3 py-5">
        <div class="mb-4 flex items-center gap-2.5 px-2.5 font-semibold">
          <span class="inline-flex size-7 items-center justify-center rounded-control bg-fg text-bg">
            <Icon name="search" size={15} />
          </span>
          Browser Lens
        </div>
        <div class="px-3 pb-1 text-xs font-semibold tracking-wide text-faint uppercase">Browse</div>
        <nav class="flex flex-col gap-0.5" aria-label="Views">
          <For each={NAV}>
            {(item) => (
              <button
                type="button"
                id={`tab-${item.tab}`}
                aria-current={tab() === item.tab ? "page" : undefined}
                class={[navItem, { "bg-sel font-medium text-fg": tab() === item.tab }]}
                onClick={() => setTab(item.tab)}
              >
                <Icon name={item.icon} />
                {item.label}
              </button>
            )}
          </For>
        </nav>
        <div class="px-3 pt-4 pb-1 text-xs font-semibold tracking-wide text-faint uppercase">
          Rules
        </div>
        <a class={navItem} href={optionsUrl}>
          <Icon name="shield" class="text-keep" />
          Keep list
        </a>
        <div class="flex-1" />
        <div class="border-t border-border pt-3">
          <a class={navItem} href={optionsUrl}>
            <Icon name="settings" />
            Settings
          </a>
        </div>
      </aside>

      <div class="flex min-w-0 flex-1 flex-col">
        <div class="flex items-center gap-3 border-b border-border bg-surface px-7 py-4">
          <Show when={tab() === "history"} fallback={<div class="flex-1" />}>
            <label class="flex h-9.5 min-w-60 flex-1 items-center gap-2 rounded-row border border-border bg-bg px-3 text-faint focus-within:border-accent">
              <Icon name="search" />
              <input
                id="search"
                type="search"
                aria-label="Search history"
                placeholder="Search: words, site:example.com, re:pattern"
                class="flex-1 bg-transparent text-fg outline-none placeholder:text-faint"
                value={query()}
                onInput={(event) => setQuery(event.currentTarget.value)}
              />
            </label>
          </Show>
          <button
            type="button"
            id="refresh"
            title="Reload this list from the browser"
            class="inline-flex h-9.5 items-center gap-1.5 rounded-row border border-border bg-surface px-3 transition-colors duration-150 ease-out hover:bg-sel"
            onClick={refresh}
          >
            <Icon name="refresh" class="text-faint" />
            Refresh
          </button>
        </div>

        <main class="mx-auto w-full max-w-5xl px-7 py-6">
          <Loading fallback={<p class="text-muted">Loading history</p>}>
            <Show when={tab() === "history"}>
              <HistoryView
                db={db}
                entries={entries()}
                hops={hops()}
                rules={rules()}
                askFirst={settings().askBeforeDeleting}
                cascade={settings().cascadeEnabled}
                query={searchQuery()}
                searching={query().trim() !== ""}
              />
            </Show>
            <Show when={tab() === "domains"}>
              <GroupView
                id="domains"
                title="Domains"
                noun="domain"
                groups={domains()}
                db={db}
                rules={rules()}
                askFirst={settings().askBeforeDeleting}
                cascade={settings().cascadeEnabled}
                onShow={(group) => {
                  setQuery(`site:${group.id}`);
                  setTab("history");
                }}
              />
            </Show>
            <Show when={tab() === "sessions"}>
              <GroupView
                id="sessions"
                title="Sessions"
                about="Pages of one site visited within 30 minutes of each other form a session."
                noun="session"
                groups={sessions()}
                db={db}
                rules={rules()}
                askFirst={settings().askBeforeDeleting}
                cascade={settings().cascadeEnabled}
              />
            </Show>
            <Show when={tab() === "hidden"}>
              <DeepScanView askFirst={settings().askBeforeDeleting} />
            </Show>
          </Loading>
        </main>
      </div>
    </div>
  );
}
