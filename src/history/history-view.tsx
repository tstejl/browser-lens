import { EmptyState } from "../ui/empty-state";
import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, For, onSettled, Show, untrack } from "solid-js";
import { cascadeLookups } from "../cascade/lookups";
import { deleteFromHistory } from "../deletion/delete-from-history";
import type { KeepRule } from "../keep-list";
import type { Hop } from "../ledger/chain-tracker";
import type { LedgerDb } from "../ledger/ledger-db";
import { TriCheckbox, type CheckState } from "../ui/checkbox";
import { Icon } from "../ui/icons";
import { createSearch, SearchButton, SearchRow } from "./search-box";
import { siteCounts } from "./search-help";
import { StickyBar } from "../ui/sticky-bar";
import {
  KindMenu,
  SelectionBar,
  SelectionSummary,
  type ConfirmFact,
  type KindOption
} from "../ui/selection-bar";
import { keepStatus } from "./bulk";
import { confirmText, doneText } from "./confirm-text";
import { showToast } from "../ui/toast";
import { createHiddenHopCount } from "./hidden-hops";
import {
  dayKey,
  hourCounts,
  BAR_GAP,
  chartLayout,
  hourWindowStart,
  keyToDate,
  MIN_HOURS,
  nextDay,
  previousDay,
  relativeDay
} from "./days";
import { ALL_KINDS, KINDS, kindCounts, kindsOf, pickByKinds, type Kind } from "./kinds";
import { activeCount, applyFilters, narrowedBy } from "./filters";
import { createFilters, FilterButton, FilterRow, type FilterType } from "../ui/filter-row";
import { Calendar } from "./calendar";
import { fmt } from "./format";
import type { HistoryEntry } from "./query";
import { clickItem, EMPTY_SELECTION, type Selection } from "./selection";
import { UrlText } from "./url-text";
import { UrlLine } from "./url-line";
import { shortUrl } from "./short-url";
import { groupByDay, groupByHour } from "./timeline";
import { fadeWhenClipped } from "../ui/fade-line";
import { foldAway, rowsFor } from "../ui/fold-away";
import { TrackerChip } from "./tracker-chip";
import { trackerParams } from "./trackers";

/** Days rendered at first; more are added as the end of the feed scrolls into view. */
const DAYS_PER_BATCH = 3;

const KIND_LABELS: Record<Kind, Pick<KindOption, "label" | "icon" | "tone">> = {
  ordinary: { label: "Normal pages", icon: null, tone: "text-faint" },
  hops: { label: "Pages with redirects", icon: "hop", tone: "text-hop" },
  trackers: { label: "Pages with trackers", icon: "tag", tone: "text-tracker" }
};

const FILTER_TYPES: readonly FilterType<Kind>[] = [
  { id: "ordinary", label: "Normal", icon: "globe", tone: "text-faint" },
  { id: "hops", label: "Redirects", icon: "hop", tone: "text-hop" },
  { id: "trackers", label: "Trackers", icon: "tag", tone: "text-tracker" }
];

function relativeLabel(key: string): string | null {
  const relative = relativeDay(key, dayKey(Date.now()));
  if (relative === "today") return "Today";
  if (relative === "yesterday") return "Yesterday";
  return null;
}

function plural(count: number, one: string, many = `${one}s`): string {
  return `${String(count)} ${count === 1 ? one : many}`;
}

/** Whether every, some or none of `urls` are selected. */
function stateOf(urls: readonly string[], selected: ReadonlySet<string>): CheckState {
  const hits = urls.filter((url) => selected.has(url)).length;
  if (hits === 0) return "none";
  return hits === urls.length ? "all" : "some";
}

/** Where the sticky bar ends; it is taller when it wraps onto two lines on narrow windows. */
function stickyBottom(): number {
  // Docked at the bottom, the bar covers nothing at the top of the window.
  if (document.documentElement.dataset["barPosition"] === "bottom") return 0;
  return document.querySelector("#sticky-bar")?.getBoundingClientRect().bottom ?? 0;
}

/** Scrolls an element to just below the sticky bar. */
function scrollToId(id: string): void {
  const target = document.querySelector(`#${CSS.escape(id)}`);
  if (target === null) return;
  const top = target.getBoundingClientRect().top + window.scrollY - stickyBottom() - 8;
  window.scrollTo({ top });
}

/** A small labeled tag on a row: hidden hops, trackers, Kept. */
const tag =
  "inline-flex h-5 items-center gap-1 rounded-chip border border-border px-1.5 whitespace-nowrap";

const iconButton =
  "inline-flex size-9 items-center justify-center rounded-control border border-border bg-surface text-faint transition-colors duration-150 ease-out hover:bg-sel disabled:cursor-default disabled:opacity-40";

function Row(props: {
  entry: HistoryEntry;
  hops: readonly Hop[];
  selected: boolean;
  kept: boolean;
  onToggle: (url: string, shift: boolean) => void;
  onDelete: (url: string) => void;
  onSameSite: (host: string) => void;
}): JSX.Element {
  const [open, setOpen] = createSignal(false);
  const trackers = createMemo(() => trackerParams(props.entry.url));
  const url = createMemo(() => shortUrl(props.entry.url));
  const name = (): string => (props.entry.title === "" ? props.entry.url : props.entry.title);
  return (
    <li
      data-row={props.entry.url}
      data-hoverable
      data-selected={props.selected ? "" : undefined}
      class={[
        "entry group rounded-row px-3 py-2 transition-colors duration-150 ease-out",
        props.selected ? "bg-sel" : "hover:bg-line"
      ]}
    >
      <div class="relative flex items-start gap-3">
        <input
          type="checkbox"
          aria-label="Select"
          class="mt-1 size-4 accent-accent"
          checked={props.selected}
          onClick={(event) => props.onToggle(props.entry.url, event.shiftKey)}
        />
        <span class="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-chip bg-line text-xs font-semibold text-muted uppercase">
          {(url().host.replace(/^www\./u, "")[0] ?? "?").toUpperCase()}
        </span>
        {/* The title and the address, each cut to one line, then the page's tags if it has any. */}
        <div class="min-w-0 flex-1">
          {/* A long title fades out at the end, and hovering shows all of it. */}
          <div class="fade-line" ref={fadeWhenClipped}>
            <a
              href={props.entry.url}
              target="_blank"
              rel="noreferrer"
              title={name()}
              class="font-medium text-fg hover:underline"
            >
              {name()}
            </a>
          </div>
          <UrlLine url={props.entry.url} />
          <Show when={props.hops.length > 0 || trackers().length > 0 || props.kept}>
            <div class="tags mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
              <Show when={props.hops.length > 0}>
                <button
                  type="button"
                  class={[tag, "hops hover:bg-sel"]}
                  aria-expanded={open() ? "true" : "false"}
                  onClick={() => setOpen((value) => !value)}
                >
                  <Icon name="hop" size={13} class="text-hop" />
                  {plural(props.hops.length, "redirect")}
                </button>
              </Show>
              <Show when={trackers().length > 0}>
                <TrackerChip params={trackers()} />
              </Show>
              <Show when={props.kept}>
                <span class={[tag, "kept-mark"]}>
                  <Icon name="pin" size={13} class="text-keep" />
                  Kept
                </span>
              </Show>
            </div>
          </Show>
          <Show when={open() && props.hops.length > 0}>
            <ul class="hop-list mt-2 flex flex-col gap-1 text-xs">
              <For each={props.hops}>
                {(hop) => (
                  <li class="flex gap-2 text-muted">
                    <span class="w-16 shrink-0 text-faint">{hop.kind}</span>
                    <UrlText class="min-w-0" text={hop.url} />
                  </li>
                )}
              </For>
            </ul>
          </Show>
        </div>
        {/* The right end: the visit time, which the row's actions replace on hover. */}
        <span class="row-time shrink-0 pt-px text-right text-xs whitespace-nowrap text-muted tabular-nums">
          {fmt().time(props.entry.lastVisitTime)}
        </span>
        <div
          class="row-actions absolute top-1 right-0 flex items-center gap-2 text-xs"
          data-selected={props.selected ? "" : undefined}
        >
          <button
            type="button"
            class="same-site inline-flex h-7 items-center gap-1.5 rounded-control border border-border bg-raised px-2.5 font-medium whitespace-nowrap text-fg hover:bg-sel"
            onClick={() =>
              props.onSameSite(
                (URL.parse(props.entry.url)?.hostname ?? url().host).replace(/^www\./u, "")
              )
            }
          >
            <Icon name="globe" size={14} class="text-muted" />
            Same site
          </button>
          <button
            type="button"
            class="row-delete inline-flex h-7 items-center gap-1.5 rounded-control border border-border bg-raised px-2.5 font-medium whitespace-nowrap text-danger hover:bg-sel"
            aria-label={`Delete ${name()}`}
            onClick={() => props.onDelete(props.entry.url)}
          >
            <Icon name="trash" size={14} />
            Delete
          </button>
        </div>
      </div>
    </li>
  );
}

/**
 * A small chart of pages per hour for one day, newest hour first, with every third hour
 * labeled. It shows the whole day when 24 bars fit, otherwise as many hours as fit, following
 * the hour in view. Click a bar to jump to that hour.
 */
function HourStrip(props: {
  counts: readonly number[];
  /** The hour at the top of the feed, or null before scrolling. */
  anchor: number | null;
  onPick: (hour: number) => void;
}): JSX.Element {
  const [layout, setLayout] = createSignal({ hours: MIN_HOURS, barWidth: 10 });
  const size = (): number => layout().hours;
  const [start, setStart] = createSignal<number | null>(null);
  const newest = (): number => {
    for (let hour = 23; hour >= 0; hour -= 1) if ((props.counts[hour] ?? 0) > 0) return hour;
    return 23;
  };
  createEffect(
    () => hourWindowStart(size(), props.anchor ?? newest(), untrack(start)),
    (value) => {
      setStart(value);
    }
  );
  const hours = createMemo(() => {
    const top = start() ?? 23;
    return Array.from({ length: size() }, (_, index) => top - index);
  });
  const max = (): number => Math.max(1, ...props.counts);
  let area: HTMLDivElement | undefined;
  onSettled(() => {
    const observer = new ResizeObserver(([item]) => {
      if (item !== undefined) setLayout(chartLayout(item.contentRect.width));
    });
    if (area !== undefined) observer.observe(area);
    return () => observer.disconnect();
  });
  return (
    <div
      ref={(el) => (area = el)}
      class="min-w-0 flex-1 text-2xs text-faint tabular-nums contain-inline-size"
    >
      <div
        id="hour-strip"
        class="flex items-start justify-center"
        style={{ gap: `${String(BAR_GAP)}px` }}
        role="list"
        aria-label="Pages per hour, newest first"
      >
        <For each={hours()}>
          {(hour) => {
            const count = (): number => props.counts[hour] ?? 0;
            const label = (): string => `${fmt().hour(hour)}, ${plural(count(), "page")}`;
            return (
              <div
                role="listitem"
                class="relative shrink-0 pb-4"
                style={{ width: `${String(layout().barWidth)}px` }}
              >
                <button
                  type="button"
                  class="group flex h-7 w-full items-end disabled:cursor-default"
                  disabled={count() === 0}
                  aria-label={label()}
                  title={label()}
                  onClick={() => props.onPick(hour)}
                >
                  <span
                    class={[
                      "w-full rounded-t-chip transition-colors duration-150 ease-out group-enabled:group-hover:bg-accent",
                      hour === props.anchor ? "bg-muted" : "bg-bar"
                    ]}
                    style={{
                      height: `${String(Math.max(count() === 0 ? 8 : 20, (count() / max()) * 100))}%`
                    }}
                  />
                </button>
                <span
                  class="absolute bottom-0 left-1/2 -translate-x-1/2 leading-none whitespace-nowrap"
                  aria-hidden="true"
                >
                  {hour % 3 === 0 ? fmt().hourShort(hour) : ""}
                </span>
              </div>
            );
          }}
        </For>
      </div>
    </div>
  );
}

/**
 * History as one feed, newest first, with a header per day. Each day and each hour has a
 * checkbox, and each day a Select menu of kinds. There is no select-all for the whole feed.
 *
 * The bar at the top holds back, the day in view and forward, an hour strip, and the selection
 * summary with Clear and Delete. Rows also delete one at a time.
 */
export function HistoryView(props: {
  db: LedgerDb;
  entries: readonly HistoryEntry[];
  hops: ReadonlyMap<string, readonly Hop[]>;
  rules: readonly KeepRule[];
  askFirst: boolean;
  /** Whether deleting a page also removes its hidden hops (the cascade setting). */
  cascade: boolean;
  query: { ok: true; matches: (entry: HistoryEntry) => boolean } | { ok: false };
  searching: boolean;
  /** Shows every page of one site (a `site:` search). */
  onSameSite: (host: string) => void;
  /** The search text, and the setter the search field calls. */
  search: string;
  onSearch: (value: string) => void;
  /** Pages visited since the list was loaded, offered in a pill under the bar. */
  newPages: number;
  onShowNew: () => void;
}): JSX.Element {
  const [selection, setSelection] = createSignal<Selection>(EMPTY_SELECTION);
  // Kept pages a bulk selection left out. Only these rows show the Kept mark, to explain the gap.
  const [skippedKept, setSkippedKept] = createSignal<ReadonlySet<string>>(new Set());
  const [shown, setShown] = createSignal(DAYS_PER_BATCH);
  const [dayInView, setDayInView] = createSignal<string | null>(null);
  const [hourInView, setHourInView] = createSignal<number | null>(null);
  // Rows deleted here leave at once; the list reloads from the browser a moment later.
  const [removed, setRemoved] = createSignal<ReadonlySet<string>>(new Set());
  const selected = (): ReadonlySet<string> => selection().selected;
  const filterState = createFilters<Kind>();
  const filters = filterState.filters;
  const filtered = (): boolean => activeCount(filters()) > 0;

  const clear = (): void => {
    setSelection(EMPTY_SELECTION);
    setSkippedKept(new Set<string>());
  };
  // A new search or filter clears the selection. Compared as text, so opening or closing the
  // filter row with nothing set keeps it.
  createEffect(
    () => `${props.search}\n${JSON.stringify(filters())}`,
    () => {
      clear();
      setShown(DAYS_PER_BATCH);
      setDayInView(null);
      window.scrollTo({ top: 0 });
    },
    { defer: true }
  );
  createEffect(
    () => props.entries,
    () => {
      setRemoved(new Set<string>());
    },
    { defer: true }
  );

  const feed = createMemo((): HistoryEntry[] => {
    const query = props.query;
    if (props.searching && !query.ok) return [];
    const gone = removed();
    const shownEntries = props.entries.filter(
      (entry) => !gone.has(entry.url) && (!props.searching || (query.ok && query.matches(entry)))
    );
    return applyFilters(
      shownEntries,
      filters(),
      (entry) => kindsOf(entry.url, props.hops.get(entry.url)?.length ?? 0),
      (entry) => entry.lastVisitTime,
      Date.now()
    );
  });
  const days = createMemo(() =>
    groupByDay(feed()).map((group) => ({
      key: group.key,
      entries: group.entries,
      hours: groupByHour(group.entries)
    }))
  );
  const dayKeys = createMemo(() => days().map((day) => day.key));
  const dayKeySet = createMemo(() => new Set(dayKeys()));
  const [calendarOpen, setCalendarOpen] = createSignal(false);
  const search = createSearch({ value: () => props.search, onInput: props.onSearch });
  const sites = createMemo(() => siteCounts(props.entries.map((entry) => entry.url)));
  const visibleDays = createMemo(() => days().slice(0, shown()));
  const order = createMemo(() =>
    visibleDays().flatMap((day) => day.entries.map((entry) => entry.url))
  );
  const current = createMemo(() => dayInView() ?? dayKeys()[0] ?? dayKey(Date.now()));
  const currentEntries = createMemo(
    () => days().find((day) => day.key === current())?.entries ?? []
  );

  const hopCount = (url: string): number => props.hops.get(url)?.length ?? 0;
  const pick = (entries: readonly HistoryEntry[], kinds: ReadonlySet<Kind>) =>
    pickByKinds(entries, kinds, hopCount, props.rules);

  /** Selects every pickable row of `entries`, or clears them if all are selected. */
  const toggleBulk = (entries: readonly HistoryEntry[], kinds: ReadonlySet<Kind>): void => {
    const picked = pick(entries, kinds);
    const chosen = new Set(selected());
    const kept = new Set(skippedKept());
    if (stateOf(picked.urls, chosen) === "all") {
      for (const url of picked.urls) chosen.delete(url);
      for (const url of picked.skipped) kept.delete(url);
    } else {
      for (const url of picked.urls) chosen.add(url);
      for (const url of picked.skipped) kept.add(url);
    }
    setSkippedKept(kept);
    setSelection({ selected: chosen, anchor: selection().anchor });
  };

  const kindOptions = (entries: readonly HistoryEntry[]): KindOption[] => {
    const counts = kindCounts(entries, hopCount);
    return KINDS.map((kind) => ({
      id: kind,
      label: KIND_LABELS[kind].label,
      icon: KIND_LABELS[kind].icon,
      tone: KIND_LABELS[kind].tone,
      count: counts[kind],
      state: stateOf(pick(entries, new Set([kind])).urls, selected())
    }));
  };

  const hiddenHops = createHiddenHopCount({
    db: props.db,
    rules: () => props.rules,
    cascade: () => props.cascade,
    pages: () => [...selected()]
  });

  const selectedDays = createMemo(() => {
    let count = 0;
    for (const day of visibleDays()) {
      if (day.entries.some((entry) => selected().has(entry.url))) count += 1;
    }
    return count;
  });
  const skipped = (): number => [...skippedKept()].filter((url) => !selected().has(url)).length;
  const summarySub = (): string | undefined => {
    const parts = [
      selectedDays() > 1 ? `on ${String(selectedDays())} days` : null,
      hiddenHops() > 0 ? `plus ${plural(hiddenHops(), "redirect")}` : null,
      skipped() > 0 ? `${plural(skipped(), "kept page")} skipped` : null
    ].filter((part) => part !== null);
    if (parts.length === 0) return undefined;
    const text = parts.join(", ");
    return text.charAt(0).toUpperCase() + text.slice(1);
  };

  const confirm = createMemo(() => {
    const urls = [...selected()];
    const kept = urls.filter((url) => keepStatus(url, props.rules) !== "not-kept");
    const text = confirmText({
      pages: urls.length,
      hiddenHops: hiddenHops(),
      kept: kept.length,
      keptWithTrackers: kept.filter((url) => trackerParams(url).length > 0).length
    });
    const facts: ConfirmFact[] = text.facts.map((fact) =>
      fact.kind === "kept"
        ? { icon: "pin", tone: "text-keep", text: fact.text }
        : { icon: "info", tone: "text-faint", text: fact.text }
    );
    return { title: text.title, facts };
  });

  const deleteUrls = async (urls: readonly string[], hops = 0): Promise<void> => {
    // The service worker sees these removals and removes their hidden hops.
    const result = await deleteFromHistory(
      urls,
      "user-selected",
      cascadeLookups(props.db, props.rules)
    );
    const done = doneText({ pages: result.allowed.length, hiddenHops: hops });
    showToast(done.title, done.detail);
    await foldAway(rowsFor("data-row", result.allowed));
    setRemoved(new Set([...removed(), ...result.allowed]));
  };
  const deleteSelected = async (): Promise<void> => {
    await deleteUrls(
      order().filter((url) => selected().has(url)),
      hiddenHops()
    );
    clear();
  };
  const deleteOne = async (url: string): Promise<void> => {
    const chosen = new Set(selected());
    chosen.delete(url);
    setSelection({ selected: chosen, anchor: selection().anchor });
    await deleteUrls([url]);
  };

  /** Scrolls to a day (or the nearest earlier day with history), rendering the feed down to it. */
  const jumpTo = (key: string): void => {
    const index = dayKeys().findIndex((day) => day <= key);
    if (index === -1) return;
    const target = dayKeys()[index] ?? key;
    setShown((count) => Math.max(count, index + 1));
    setDayInView(target);
    setTimeout(() => scrollToId(`day-${target}`), 0);
  };

  let feedEnd: HTMLDivElement | undefined;
  const trackDayInView = (): void => {
    const line = stickyBottom() + 8;
    let inView: string | null = null;
    for (const section of document.querySelectorAll<HTMLElement>("[data-day]")) {
      if (section.getBoundingClientRect().top > line) break;
      inView = section.dataset["day"] ?? null;
    }
    let hour: number | null = null;
    if (inView !== null) {
      for (const section of document.querySelectorAll<HTMLElement>(
        `[data-day="${inView}"] [data-hour]`
      )) {
        if (section.getBoundingClientRect().top > line) break;
        hour = Number(section.dataset["hour"]);
      }
    }
    setDayInView(inView);
    setHourInView(hour);
  };
  let frame = 0;
  const onScroll = (): void => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(trackDayInView);
  };
  onSettled(() => {
    const more = new IntersectionObserver(
      (items) => {
        if (items.some((item) => item.isIntersecting)) {
          setShown((count) => count + DAYS_PER_BATCH);
        }
      },
      { rootMargin: "800px" }
    );
    if (feedEnd !== undefined) more.observe(feedEnd);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      more.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  });

  const prev = (): string | null => previousDay(dayKeys(), current());
  const next = (): string | null => nextDay(dayKeys(), current());

  return (
    <div class="flex flex-col gap-4">
      <StickyBar
        below={
          props.newPages > 0 ? (
            <button
              type="button"
              id="new-pages"
              class="pop-in mt-1 inline-flex h-8 items-center gap-1.5 rounded-control border border-border bg-raised px-3 text-sm text-fg shadow-raised transition duration-150 ease-out hover:bg-sel active:scale-97"
              onClick={() => props.onShowNew()}
            >
              <Icon name="refresh" size={14} class="text-muted" />
              {plural(props.newPages, "new page")}
            </button>
          ) : undefined
        }
        status={
          <SelectionSummary
            active={selected().size > 0}
            head={`${plural(selected().size, "page")} selected`}
            sub={summarySub()}
          />
        }
        searchOpen={search.open()}
        searchRow={
          <SearchRow
            value={props.search}
            onInput={props.onSearch}
            onClose={search.close}
            label="Search history"
            sites={sites()}
            placeholder="Search titles and addresses"
          />
        }
        rowOpen={filterState.open()}
        row={
          <div
            onKeyDown={(event) => {
              if (event.key === "Escape") filterState.toggle();
            }}
          >
            <FilterRow
              types={FILTER_TYPES}
              filters={filterState.shown()}
              onChange={filterState.set}
            />
          </div>
        }
      >
        <SearchButton open={search.open()} onToggle={search.toggle} />
        <FilterButton open={filterState.open()} filters={filters()} onToggle={filterState.toggle} />
        <Show when={props.searching || filtered()}>
          <div class="flex min-w-0 grow-12 basis-0 items-baseline gap-2 px-1">
            <span id="match-label" class="font-semibold whitespace-nowrap">
              {narrowedBy(props.searching, filtered())}
            </span>
            <span id="match-count" class="text-sm whitespace-nowrap text-muted">
              {props.searching && !props.query.ok
                ? "Invalid regex in search"
                : plural(feed().length, "page")}
            </span>
          </div>
        </Show>
        <Show when={!props.searching && !filtered()}>
          {/* The date controls and the chart share one flex item: the chart takes the room left
              on the row and never pushes Clear and Delete onto a second line. */}
          <div class="flex grow-12 basis-0 items-center gap-3">
            {/* The calendar spans from the back button to the forward button. */}
            <div class="relative flex shrink-0 items-center gap-3">
              <button
                type="button"
                id="previous-day"
                class={iconButton}
                aria-label="Previous day"
                disabled={prev() === null}
                onClick={() => {
                  const key = prev();
                  if (key !== null) jumpTo(key);
                }}
              >
                <Icon name="left" />
              </button>
              <button
                type="button"
                id="pick-day"
                aria-haspopup="dialog"
                aria-expanded={calendarOpen() ? "true" : "false"}
                class={[
                  "flex w-52 shrink-0 flex-col items-center rounded-control px-2 py-0.5 leading-tight transition-colors duration-150 ease-out hover:bg-sel",
                  calendarOpen() ? "bg-sel" : ""
                ]}
                onClick={() => setCalendarOpen((value) => !value)}
              >
                <span class="text-xs text-muted">{relativeLabel(current()) ?? "Showing"}</span>
                <span id="day-title" class="inline-flex items-center gap-1 font-semibold">
                  {fmt().day(keyToDate(current()))}
                  <Icon
                    name="down"
                    size={13}
                    class={`text-faint transition-transform duration-150 ease-out ${calendarOpen() ? "rotate-180" : ""}`}
                  />
                </span>
              </button>
              <button
                type="button"
                id="next-day"
                class={iconButton}
                aria-label="Next day"
                disabled={next() === null}
                onClick={() => {
                  const key = next();
                  if (key !== null) jumpTo(key);
                }}
              >
                <Icon name="right" />
              </button>
              <Show when={calendarOpen()}>
                <Calendar
                  value={current()}
                  days={dayKeySet()}
                  onClose={() => setCalendarOpen(false)}
                  onPick={(key) => {
                    setCalendarOpen(false);
                    jumpTo(key);
                  }}
                />
              </Show>
            </div>
            <HourStrip
              counts={hourCounts(currentEntries())}
              anchor={dayInView() === null ? null : hourInView()}
              onPick={(hour) => scrollToId(`hour-${current()}-${String(hour)}`)}
            />
          </div>
        </Show>
        <SelectionBar
          count={selected().size}
          askFirst={props.askFirst}
          confirmTitle={confirm().title}
          confirmFacts={confirm().facts}
          onClear={clear}
          onDelete={deleteSelected}
        />
      </StickyBar>

      {/* A filter or a search bounds the list, so it may be selected whole. The plain feed has
          no such checkbox: selecting all of history should never be one click. */}
      <Show when={(filtered() || props.searching) && feed().length > 0}>
        <div class="flex items-center gap-3 px-4">
          <TriCheckbox
            id="select-matches"
            label={`Select all ${plural(pick(feed(), ALL_KINDS).urls.length, "match", "matches")}`}
            class="font-semibold"
            state={stateOf(pick(feed(), ALL_KINDS).urls, selected())}
            onChange={() => toggleBulk(feed(), ALL_KINDS)}
          />
        </div>
      </Show>

      <Show
        when={days().length > 0}
        fallback={
          <EmptyState
            icon={props.searching || filtered() ? "search" : "clock"}
            text={props.searching || filtered() ? "No pages match." : "No history yet."}
          />
        }
      >
        <For each={visibleDays()} keyed={(day) => day.key}>
          {(day) => {
            const urls = (): readonly string[] => pick(day().entries, ALL_KINDS).urls;
            return (
              <section
                id={`day-${day().key}`}
                data-day={day().key}
                data-fold
                class="flex flex-col gap-3"
              >
                <div class="flex items-center gap-3 px-1 pt-3">
                  <TriCheckbox
                    label={fmt().day(keyToDate(day().key))}
                    class="select-day text-lg font-semibold"
                    state={stateOf(urls(), selected())}
                    onChange={() => toggleBulk(day().entries, ALL_KINDS)}
                  />
                  <Show when={relativeLabel(day().key)}>
                    {(label) => <span class="text-sm text-muted">{label()}</span>}
                  </Show>
                  <span class="text-sm text-faint">{plural(day().entries.length, "page")}</span>
                  <KindMenu
                    label={`Select in ${fmt().day(keyToDate(day().key))}`}
                    all={{ count: day().entries.length, state: stateOf(urls(), selected()) }}
                    onAll={() => toggleBulk(day().entries, ALL_KINDS)}
                    kinds={kindOptions(day().entries)}
                    onKind={(id) => toggleBulk(day().entries, new Set([id as Kind]))}
                  />
                </div>
                <For each={day().hours} keyed={(hour) => hour.hour}>
                  {(hour) => {
                    const hourUrls = (): readonly string[] => pick(hour().entries, ALL_KINDS).urls;
                    return (
                      <section
                        id={`hour-${day().key}-${String(hour().hour)}`}
                        data-hour={hour().hour}
                        data-fold
                        class="rounded-panel border border-border bg-surface p-2"
                      >
                        <div class="flex items-center gap-3 px-3 pt-1.5 pb-2">
                          <TriCheckbox
                            label={fmt().hour(hour().hour)}
                            class="select-hour tabular-nums"
                            state={stateOf(hourUrls(), selected())}
                            onChange={() => toggleBulk(hour().entries, ALL_KINDS)}
                          />
                          <span class="text-xs text-muted">
                            {plural(hour().entries.length, "page")}
                          </span>
                        </div>
                        <ul class="flex flex-col">
                          <For each={hour().entries} keyed={(entry) => entry.url}>
                            {(entry) => (
                              <Row
                                entry={entry()}
                                hops={props.hops.get(entry().url) ?? []}
                                selected={selected().has(entry().url)}
                                kept={
                                  skippedKept().has(entry().url) && !selected().has(entry().url)
                                }
                                onSameSite={props.onSameSite}
                                onToggle={(url, shift) =>
                                  setSelection(clickItem(order(), selection(), url, shift))
                                }
                                onDelete={(url) => void deleteOne(url)}
                              />
                            )}
                          </For>
                        </ul>
                      </section>
                    );
                  }}
                </For>
              </section>
            );
          }}
        </For>
      </Show>
      <div ref={(el) => (feedEnd = el)} class="h-px" />
    </div>
  );
}
