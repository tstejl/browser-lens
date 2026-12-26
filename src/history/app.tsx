import { Toaster } from "../ui/toast";
import type { JSX } from "@solidjs/web";
import { durationMs } from "../ui/motion";
import { createEffect, createMemo, createSignal, For, Loading, onSettled, Show } from "solid-js";
import { parseKeepList } from "../keep-list";
import type { Hop } from "../ledger/chain-tracker";
import { openLedger } from "../ledger/ledger-db";
import { makeDateTimeFormat } from "../datetime";
import { language, showLanguage, t } from "../i18n";
import { dateLocale } from "../i18n/language";
import { loadSettings, updateSettings } from "../settings";
import { DebugPanel, startDebug } from "../debug/panel";
import { provideBarLayout } from "../ui/bar-layout";
import { otherMode, shownMode, type Mode } from "../theme-mode";
import { applyTheme, centerOf, revealTheme } from "../ui/reveal";
import { Icon, type IconName } from "../ui/icons";
import { DeepScanView } from "./deep-scan-view";
import { fmt, setFmt } from "./format";
import { hostOf, summarizeDomains } from "./domains";
import { HistoryView } from "./history-view";
import { RefreshButton } from "./refresh-button";
import { KeepListView } from "./keep-list-view";
import { parseRoute, routeHash, type View } from "./route";
import { PageHeader } from "../ui/page-header";
import { SettingsView } from "./settings-view";
import { GroupView, type PageGroup } from "./group-view";
import { matches, parseQuery, toEntry, type HistoryEntry } from "./query";
import { describeSession, groupSessions } from "./sessions";

const db = openLedger();

/** Each view has its own hue, on a small tinted tile, so the sidebar reads at a glance. */
const BROWSE: readonly { view: View; icon: IconName; tone: string }[] = [
  { view: "history", icon: "clock", tone: "text-accent" },
  { view: "domains", icon: "globe", tone: "text-domain" },
  { view: "sessions", icon: "layers", tone: "text-hop" },
  { view: "hidden", icon: "scan", tone: "text-tracker" }
];

/** A view's icon on its tinted tile. */
function NavIcon(props: { icon: IconName; tone: string }): JSX.Element {
  return (
    <span class={["nav-tile", props.tone]}>
      <Icon name={props.icon} size={16} />
    </span>
  );
}

async function loadHistory(): Promise<HistoryEntry[]> {
  const items = await chrome.history.search({ text: "", startTime: 0, maxResults: 100_000 });
  return items.flatMap((item) => {
    const entry = toEntry(item);
    return entry === null ? [] : [entry];
  });
}

const navItem =
  "flex h-10 w-full items-center gap-3 rounded-control px-2 font-medium text-fg transition-colors duration-150 ease-out hover:bg-sel";

function NavButton(props: {
  view: View;
  icon: IconName;
  tone?: string;
  current: View;
  onPick: (view: View) => void;
}): JSX.Element {
  return (
    <button
      type="button"
      id={`tab-${props.view}`}
      aria-current={props.current === props.view ? "page" : undefined}
      class={[navItem, { "bg-sel font-semibold": props.current === props.view }]}
      onClick={() => props.onPick(props.view)}
    >
      <NavIcon icon={props.icon} tone={props.tone ?? "text-muted"} />
      {t().nav[props.view]}
    </button>
  );
}

/** The help in a view's info panel. Settings has none: each setting explains itself. */
function pageInfo(view: View): readonly string[] | undefined {
  return view === "settings" ? undefined : t().pageInfo[view];
}

export function HistoryApp(): JSX.Element {
  // The view and the History search live in the address, so Back, Forward and reload work.
  const start = parseRoute(location.hash);
  const [tab, setTabRaw] = createSignal<View>(start.view);
  const [query, setQueryRaw] = createSignal(start.query);
  const [version, setVersion] = createSignal(0);
  /** Pages removed from history since the last load; their rows leave without a reload. */
  const [gone, setGone] = createSignal<ReadonlySet<string>>(new Set());
  /** Pages visited since the last load. The list waits for Refresh or the pill to show them. */
  const [visited, setVisited] = createSignal<ReadonlySet<string>>(new Set());
  const [loadedAt, setLoadedAt] = createSignal(Date.now());
  const refresh = (): void => {
    setGone(new Set<string>());
    setVisited(new Set<string>());
    setLoadedAt(Date.now());
    setVersion((value) => value + 1);
  };
  let typing: ReturnType<typeof setTimeout> | undefined;
  const go = (view: View, search: string): void => {
    clearTimeout(typing);
    const hash = routeHash({ view, query: search });
    if (hash !== location.hash) history.pushState(null, "", hash);
    setTabRaw(view);
    setQueryRaw(search);
  };
  const setTab = (view: View): void => go(view, view === "history" ? query() : "");
  /**
   * Typing in the search updates the address once typing pauses, replacing it rather than
   * adding a Back step per key.
   */
  const setQuery = (search: string): void => {
    setQueryRaw(search);
    clearTimeout(typing);
    typing = setTimeout(() => {
      const hash = routeHash({ view: "history", query: query() });
      if (tab() === "history" && hash !== location.hash) history.replaceState(null, "", hash);
    }, 500);
  };
  const [settingsVersion, setSettingsVersion] = createSignal(0);
  if (BL_DEBUG) startDebug();
  // The bar's drag handle changes the same settings as Settings > Appearance.
  const changeLayout = async (change: Parameters<typeof updateSettings>[0]): Promise<void> => {
    await updateSettings(change);
    setSettingsVersion((value) => value + 1);
  };
  provideBarLayout((change) => void changeLayout(change));

  const loaded = createMemo(() => {
    version();
    return loadHistory();
  });
  const entries = createMemo(() => {
    const removed = gone();
    const list = loaded();
    return removed.size === 0 ? list : list.filter((entry) => !removed.has(entry.url));
  });
  const settings = createMemo(() => {
    version();
    settingsVersion();
    return loadSettings();
  });
  createEffect(
    () => settings().theme,
    (theme) => {
      applyTheme(theme);
    }
  );
  createEffect(
    () => settings().language,
    (setting) => {
      showLanguage(setting);
    }
  );
  createEffect(
    () => ({ prefs: settings().dateTime, locale: dateLocale(language(), navigator.languages) }),
    ({ prefs, locale }) => {
      setFmt(makeDateTimeFormat(prefs, locale, navigator.language));
    }
  );
  createEffect(
    () => settings().density,
    (density) => {
      document.documentElement.dataset["density"] = density;
    }
  );
  createEffect(
    () => settings().darkWeight,
    (weight) => {
      document.documentElement.dataset["darkWeight"] = weight;
    }
  );
  createEffect(
    () => settings().barPosition,
    (position) => {
      document.documentElement.dataset["barPosition"] = position;
    }
  );
  createEffect(
    () => settings().barStyle,
    (style) => {
      document.documentElement.dataset["barStyle"] = style;
    }
  );
  createEffect(
    () => settings().reduceTransparency,
    (reduce) => {
      document.documentElement.dataset["transparency"] = reduce ? "reduced" : "normal";
    }
  );
  // The switch by the logo shows the other mode, so it needs to know the system's.
  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const [systemDark, setSystemDark] = createSignal(darkQuery.matches);
  const mode = (): Mode => shownMode(settings().theme, systemDark());
  const switchMode = async (event: MouseEvent): Promise<void> => {
    const next = otherMode(mode());
    const { x, y } = centerOf(event);
    revealTheme(next, x, y);
    await updateSettings({ theme: next });
    setSettingsVersion((value) => value + 1);
  };
  const onScheme = (event: MediaQueryListEvent): void => {
    setSystemDark(event.matches);
  };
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
      detail: t().common.range(fmt().whenWithDay(session.start), fmt().time(session.end)),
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
      detail: t().groups.lastVisit(fmt().whenWithDay(domain.lastVisit)),
      entries: byHost.get(domain.host) ?? [],
      hiddenHops: domain.hiddenHops
    }));
  });

  const onPop = (): void => {
    const route = parseRoute(location.hash);
    setTabRaw(route.view);
    setQueryRaw(route.query);
  };
  // Removed pages leave the list wherever they were deleted (this page, chrome://history,
  // the cascade), without reloading: a reload would also pull in new visits, and the list
  // should change only when the user acts. New visits are counted for the pill instead.
  const onRemoved = (removed: chrome.history.RemovedResult): void => {
    if (removed.allHistory) {
      refresh();
      return;
    }
    const urls = removed.urls ?? [];
    // After the row's own fold-away, so a row deleted here never vanishes mid-animation.
    setTimeout(() => setGone(new Set([...gone(), ...urls])), durationMs("base") + 50);
  };
  const onVisited = (item: chrome.history.HistoryItem): void => {
    if (item.url !== undefined) setVisited(new Set([...visited(), item.url]));
  };
  onSettled(() => {
    chrome.history.onVisitRemoved.addListener(onRemoved);
    chrome.history.onVisited.addListener(onVisited);
    window.addEventListener("popstate", onPop);
    darkQuery.addEventListener("change", onScheme);
    return () => {
      chrome.history.onVisitRemoved.removeListener(onRemoved);
      chrome.history.onVisited.removeListener(onVisited);
      window.removeEventListener("popstate", onPop);
      darkQuery.removeEventListener("change", onScheme);
    };
  });

  return (
    <div class="flex min-h-screen bg-bg font-sans text-sm text-fg antialiased">
      <Toaster />
      {BL_DEBUG ? <DebugPanel /> : undefined}
      <aside class="sticky top-0 flex h-screen w-64 shrink-0 flex-col gap-1 border-r border-border bg-surface px-3 pt-edge pb-5">
        <div id="sidebar-head" class="mb-5 flex h-head items-center gap-3 pr-1 pl-2 font-semibold">
          <span class="inline-flex size-head items-center justify-center rounded-control bg-fg text-bg">
            <Icon name="search" size={16} />
          </span>
          Browser Lens
          {/* Shows what a click gives: a moon in light mode, a sun in dark mode. */}
          <Loading fallback={<span class="ml-auto size-head" />}>
            <button
              type="button"
              id="theme-switch"
              class="ml-auto inline-flex size-head items-center justify-center rounded-control border border-border text-muted transition-colors duration-150 ease-out hover:bg-sel hover:text-fg"
              aria-label={mode() === "dark" ? t().nav.toLight : t().nav.toDark}
              title={mode() === "dark" ? t().nav.toLight : t().nav.toDark}
              onClick={(event) => void switchMode(event)}
            >
              <Icon name={mode() === "dark" ? "sun" : "moon"} size={16} />
            </button>
          </Loading>
        </div>
        <div class="px-3 pb-2 text-xs font-semibold tracking-wide text-muted uppercase">
          {t().nav.browse}
        </div>
        <nav class="flex flex-col gap-1" aria-label={t().nav.views}>
          <For each={BROWSE}>
            {(item) => (
              <button
                type="button"
                id={`tab-${item.view}`}
                aria-current={tab() === item.view ? "page" : undefined}
                class={[navItem, { "bg-sel font-semibold": tab() === item.view }]}
                onClick={() => setTab(item.view)}
              >
                <NavIcon icon={item.icon} tone={item.tone} />
                {t().nav[item.view]}
              </button>
            )}
          </For>
        </nav>
        <div class="px-3 pt-5 pb-2 text-xs font-semibold tracking-wide text-muted uppercase">
          {t().nav.rules}
        </div>
        <NavButton view="keep-list" icon="pin" tone="text-keep" current={tab()} onPick={setTab} />
        <div class="flex-1" />
        <div class="flex flex-col gap-1 border-t border-border pt-3">
          <RefreshButton
            updatedAt={loadedAt()}
            newPages={visited().size}
            reload={async () => {
              await loadHistory();
              refresh();
            }}
          />
          <NavButton view="settings" icon="settings" current={tab()} onPick={setTab} />
        </div>
      </aside>

      <div class="flex min-w-0 flex-1 flex-col">
        <main class="mx-auto flex w-full max-w-5xl flex-col gap-4 px-7 py-edge">
          {/* Settings draws its own header, with the save status at its end. */}
          <Show when={tab() !== "settings"}>
            <PageHeader title={t().nav[tab()]} points={pageInfo(tab())} />
          </Show>
          <Loading fallback={<p class="text-muted">{t().nav.loadingHistory}</p>}>
            <Show when={tab() === "history"}>
              <HistoryView
                db={db}
                onSameSite={(host) => go("history", `site:${host}`)}
                entries={entries()}
                hops={hops()}
                rules={rules()}
                askFirst={settings().askBeforeDeleting}
                cascade={settings().cascadeEnabled}
                query={searchQuery()}
                searching={query().trim() !== ""}
                search={query()}
                onSearch={setQuery}
                newPages={visited().size}
                onShowNew={() => {
                  refresh();
                  window.scrollTo({ top: 0 });
                }}
              />
            </Show>
            <Show when={tab() === "domains"}>
              <GroupView
                loadedAt={loadedAt()}
                id="domains"
                count={t().groups.sites}
                groups={domains()}
                db={db}
                rules={rules()}
                askFirst={settings().askBeforeDeleting}
                cascade={settings().cascadeEnabled}
                onShowAll={(group) => go("history", `site:${group.id}`)}
              />
            </Show>
            <Show when={tab() === "sessions"}>
              <GroupView
                loadedAt={loadedAt()}
                id="sessions"
                count={t().groups.sessions}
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
            <Show when={tab() === "keep-list"}>
              <KeepListView
                source={settings().keepList}
                entries={entries()}
                onChange={async (keepList) => {
                  await updateSettings({ keepList });
                  setSettingsVersion((value) => value + 1);
                }}
              />
            </Show>
            <Show when={tab() === "settings"}>
              <SettingsView
                settings={settings()}
                db={db}
                version={version() + settingsVersion()}
                onSaved={() => setSettingsVersion((value) => value + 1)}
              />
            </Show>
          </Loading>
        </main>
      </div>
    </div>
  );
}
