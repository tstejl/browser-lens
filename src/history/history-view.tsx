import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { cascadeLookups } from "../cascade/lookups";
import { planCascade } from "../cascade/plan";
import { deleteFromHistory } from "../deletion/delete-from-history";
import type { KeepRule } from "../keep-list";
import type { Hop } from "../ledger/chain-tracker";
import type { LedgerDb } from "../ledger/ledger-db";
import type { CheckState } from "../ui/checkbox";
import { TriCheckbox } from "../ui/checkbox";
import { Icon } from "../ui/icons";
import { SelectionBar, type KindOption } from "../ui/selection-bar";
import { keepStatus } from "./bulk";
import {
  dayKey,
  daysWithHistory,
  entriesOn,
  hourCounts,
  keyToDate,
  nextDay,
  previousDay,
  relativeDay
} from "./days";
import { KINDS, kindCounts, pickByKinds, type Kind } from "./kinds";
import type { HistoryEntry } from "./query";
import { clickItem, EMPTY_SELECTION, type Selection } from "./selection";
import { shortUrl } from "./short-url";
import { groupByDay, groupByHour } from "./timeline";
import { trackerParams } from "./trackers";

const PAGE_SIZE = 300;

const KIND_LABELS: Record<Kind, Pick<KindOption, "label" | "icon" | "tone">> = {
  ordinary: { label: "Ordinary pages", icon: "circle", tone: "text-faint" },
  hops: { label: "Pages with hidden hops", icon: "hop", tone: "text-hop" },
  trackers: { label: "Pages with trackers", icon: "tag", tone: "text-tracker" }
};

function dayTitle(key: string): string {
  return keyToDate(key).toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long"
  });
}

function dayEyebrow(key: string): string {
  const relative = relativeDay(key, dayKey(Date.now()));
  if (relative === "today") return "Today";
  if (relative === "yesterday") return "Yesterday";
  return keyToDate(key).getFullYear() === new Date().getFullYear()
    ? "Earlier"
    : String(keyToDate(key).getFullYear());
}

function hourLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

function formatTime(time: number): string {
  return new Date(time).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });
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

function Row(props: {
  entry: HistoryEntry;
  hops: readonly Hop[];
  selected: boolean;
  kept: boolean;
  onToggle: (url: string, shift: boolean) => void;
}): JSX.Element {
  const [open, setOpen] = createSignal(false);
  const trackers = createMemo(() => trackerParams(props.entry.url));
  const url = createMemo(() => shortUrl(props.entry.url));
  return (
    <li
      class={[
        "entry rounded-row px-3 py-2 transition-colors duration-150 ease-out",
        props.selected ? "bg-sel" : "hover:bg-line"
      ]}
    >
      <div class="flex items-start gap-3">
        <input
          type="checkbox"
          aria-label="Select"
          class="mt-1 size-4 accent-accent"
          checked={props.selected}
          onClick={(event) => props.onToggle(props.entry.url, event.shiftKey)}
        />
        <span class="w-12 pt-px text-xs text-muted tabular-nums">
          {formatTime(props.entry.lastVisitTime)}
        </span>
        <span class="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-chip bg-line text-xs font-semibold text-muted uppercase">
          {(url().host.replace(/^www\./u, "")[0] ?? "?").toUpperCase()}
        </span>
        <div class="min-w-0 flex-1">
          <a
            href={props.entry.url}
            target="_blank"
            rel="noreferrer"
            class="font-medium break-words text-fg hover:underline"
          >
            {props.entry.title === "" ? props.entry.url : props.entry.title}
          </a>
          <div class="text-xs break-all">
            <span class="text-muted">{url().host}</span>
            <span class="text-faint">{url().rest}</span>
          </div>
        </div>
        <div class="flex shrink-0 items-center gap-3 pt-px text-xs text-muted">
          <Show when={props.kept}>
            <span class="inline-flex items-center gap-1" title="On your keep list">
              <Icon name="shield" size={14} class="text-keep" />
              Kept
            </span>
          </Show>
          <Show when={trackers().length > 0}>
            <span class="inline-flex items-center gap-1" title="Tracking parameters">
              <Icon name="tag" size={14} class="text-tracker" />
              {trackers().join(", ")}
            </span>
          </Show>
          <Show when={props.hops.length > 0}>
            <button
              type="button"
              class="hops inline-flex items-center gap-1 rounded-chip px-1.5 py-0.5 hover:bg-sel"
              aria-expanded={open() ? "true" : "false"}
              onClick={() => setOpen((value) => !value)}
            >
              <Icon name="hop" size={14} class="text-hop" />
              {plural(props.hops.length, "hidden hop")}
            </button>
          </Show>
        </div>
      </div>
      <Show when={open() && props.hops.length > 0}>
        <ul class="hop-list mt-2 ml-22 flex flex-col gap-1 text-xs">
          <For each={props.hops}>
            {(hop) => (
              <li class="flex gap-2 break-all text-muted">
                <span class="w-16 shrink-0 text-faint">{hop.kind}</span>
                {hop.url}
              </li>
            )}
          </For>
        </ul>
      </Show>
    </li>
  );
}

function HourStrip(props: {
  counts: readonly number[];
  onPick: (hour: number) => void;
}): JSX.Element {
  const max = (): number => Math.max(1, ...props.counts);
  const hours = Array.from({ length: 24 }, (_, index) => 23 - index);
  return (
    <div class="rounded-panel border border-border bg-surface px-4 pt-3.5 pb-2.5">
      <div class="flex h-14 items-end gap-1" role="list" aria-label="Pages per hour, newest first">
        <For each={hours}>
          {(hour) => {
            const count = (): number => props.counts[hour] ?? 0;
            return (
              <button
                type="button"
                role="listitem"
                class="group flex h-full flex-1 items-end disabled:cursor-default"
                disabled={count() === 0}
                aria-label={`${hourLabel(hour)}, ${plural(count(), "page")}`}
                title={`${hourLabel(hour)}, ${plural(count(), "page")}`}
                onClick={() => props.onPick(hour)}
              >
                <span
                  class="w-full rounded-t-chip bg-bar transition-colors duration-150 ease-out group-enabled:group-hover:bg-accent"
                  style={{
                    height: `${String(Math.max(count() === 0 ? 2 : 8, (count() / max()) * 100))}%`
                  }}
                />
              </button>
            );
          }}
        </For>
      </div>
      <div class="mt-1.5 flex text-xs text-faint tabular-nums">
        <span class="flex-1">23:00</span>
        <span class="flex-1 text-center">12:00</span>
        <span class="flex-1 text-right">00:00</span>
      </div>
    </div>
  );
}

const scrollToHour = (hour: number): void => {
  document.querySelector(`#hour-${String(hour)}`)?.scrollIntoView({ block: "start" });
};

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
}): JSX.Element {
  const [day, setDayRaw] = createSignal(dayKey(Date.now()));
  const [selection, setSelection] = createSignal<Selection>(EMPTY_SELECTION);
  const [skipped, setSkipped] = createSignal(0);
  const [limit, setLimit] = createSignal(PAGE_SIZE);
  const selected = (): ReadonlySet<string> => selection().selected;

  const clear = (): void => {
    setSelection(EMPTY_SELECTION);
    setSkipped(0);
  };
  // Selection never reaches rows that are not on screen: changing day clears it.
  const setDay = (key: string): void => {
    clear();
    setLimit(PAGE_SIZE);
    setDayRaw(key);
    window.scrollTo({ top: 0 });
  };

  // A new search changes the rows in view, so it clears the selection too.
  createEffect(
    () => [props.searching, props.query],
    () => clear(),
    { defer: true }
  );

  const days = createMemo(() => daysWithHistory(props.entries));
  const prev = createMemo(() => previousDay(days(), day()));
  const next = createMemo(() => nextDay(days(), day()));

  /** The rows in view: one day, or search results across all history. */
  const scope = createMemo((): HistoryEntry[] => {
    const query = props.query;
    if (props.searching) {
      if (!query.ok) return [];
      return props.entries
        .filter((entry) => query.matches(entry))
        .toSorted((a, b) => b.lastVisitTime - a.lastVisitTime)
        .slice(0, limit());
    }
    return entriesOn(props.entries, day());
  });
  const totalMatches = createMemo(() => {
    const query = props.query;
    return props.searching && query.ok ? props.entries.filter((e) => query.matches(e)).length : 0;
  });
  const groups = createMemo(() =>
    groupByDay(scope()).map((group) => ({ key: group.key, hours: groupByHour(group.entries) }))
  );
  const order = createMemo(() => scope().map((entry) => entry.url));

  const hopCount = (url: string): number => props.hops.get(url)?.length ?? 0;
  const pick = (entries: readonly HistoryEntry[], kinds: ReadonlySet<Kind>) =>
    pickByKinds(entries, kinds, hopCount, props.rules);
  const ALL = new Set<Kind>(KINDS);

  /** Ticks every pickable row of `entries`, or unticks them if all are ticked. */
  const toggleBulk = (entries: readonly HistoryEntry[], kinds: ReadonlySet<Kind>): void => {
    const picked = pick(entries, kinds);
    const ticked = new Set(selected());
    if (stateOf(picked.urls, ticked) === "all") {
      for (const url of picked.urls) ticked.delete(url);
      setSkipped(0);
    } else {
      for (const url of picked.urls) ticked.add(url);
      setSkipped(picked.skippedKept);
    }
    setSelection({ selected: ticked, anchor: selection().anchor });
  };

  const counts = createMemo(() => kindCounts(scope(), hopCount));
  const kindOptions = createMemo((): KindOption[] =>
    KINDS.map((kind) => ({
      id: kind,
      label: KIND_LABELS[kind].label,
      icon: KIND_LABELS[kind].icon,
      tone: KIND_LABELS[kind].tone,
      count: counts()[kind],
      state: stateOf(pick(scope(), new Set([kind])).urls, selected())
    }))
  );

  // Hidden hops the cascade will remove with the selection: the same plan the service worker
  // runs, so hops on the keep list or still reached from other pages are not counted.
  const [hiddenHops, setHiddenHops] = createSignal(0);
  let planRun = 0;
  createEffect(
    () => [...selected()],
    (pages) => {
      const run = ++planRun;
      if (pages.length === 0 || !props.cascade) {
        setHiddenHops(0);
        return;
      }
      const count = async (): Promise<number> => {
        try {
          return (await planCascade(pages, cascadeLookups(props.db, props.rules))).deleteUrls
            .length;
        } catch {
          return 0;
        }
      };
      // oxlint-disable-next-line typescript/no-floating-promises -- count() never rejects.
      count().then((value) => {
        if (run === planRun) setHiddenHops(value);
        return value;
      });
    }
  );

  const remove = async (): Promise<void> => {
    const pages = order().filter((url) => selected().has(url));
    // The service worker sees these removals and removes their hidden hops.
    await deleteFromHistory(pages, "user-selected", cascadeLookups(props.db, props.rules));
    clear();
  };

  return (
    <div class="flex flex-col gap-4">
      <Show
        when={!props.searching}
        fallback={
          <div>
            <div class="text-xs font-semibold tracking-wide text-muted uppercase">Search</div>
            <h1 id="count" class="text-2xl font-semibold">
              <Show when={props.query.ok} fallback="Invalid regex in search">
                {plural(totalMatches(), "page")}
              </Show>
            </h1>
          </div>
        }
      >
        <div class="flex flex-wrap items-end gap-3">
          <div class="mr-auto">
            <div class="text-xs font-semibold tracking-wide text-muted uppercase">
              {dayEyebrow(day())}
            </div>
            <h1 id="day-title" class="text-2xl font-semibold">
              {dayTitle(day())}
            </h1>
          </div>
          <Show when={prev()}>
            {(key) => (
              <button
                type="button"
                id="previous-day"
                class="inline-flex h-9 items-center gap-1.5 rounded-control border border-border bg-surface px-3 hover:bg-sel"
                onClick={() => setDay(key())}
              >
                <Icon name="left" class="text-faint" />
                {dayTitle(key())}
              </button>
            )}
          </Show>
          <button
            type="button"
            id="next-day"
            aria-label={next() === null ? "No later day" : `Go to ${dayTitle(next() ?? "")}`}
            title={next() === null ? undefined : dayTitle(next() ?? "")}
            class="inline-flex size-9 items-center justify-center rounded-control border border-border bg-surface hover:bg-sel disabled:opacity-40"
            disabled={next() === null}
            onClick={() => {
              const key = next();
              if (key !== null) setDay(key);
            }}
          >
            <Icon name="right" class="text-faint" />
          </button>
          <label class="relative inline-flex size-9 cursor-pointer items-center justify-center rounded-control border border-border bg-surface hover:bg-sel">
            <Icon name="calendar" class="text-faint" />
            <input
              type="date"
              id="pick-day"
              aria-label="Pick a day"
              class="absolute inset-0 cursor-pointer opacity-0"
              max={dayKey(Date.now())}
              value={day()}
              onChange={(event) => {
                if (event.currentTarget.value !== "") setDay(event.currentTarget.value);
              }}
            />
          </label>
        </div>
        <HourStrip counts={hourCounts(scope())} onPick={scrollToHour} />
      </Show>

      <SelectionBar
        allLabel={props.searching ? "All results" : "Whole day"}
        allState={stateOf(pick(scope(), ALL).urls, selected())}
        onAll={() => toggleBulk(scope(), ALL)}
        kinds={kindOptions()}
        onKind={(id) => toggleBulk(scope(), new Set([id as Kind]))}
        count={selected().size}
        head={
          selected().size === 0 ? "Nothing selected" : `${plural(selected().size, "page")} selected`
        }
        sub={hiddenHops() > 0 ? `plus ${plural(hiddenHops(), "hidden hop")}` : undefined}
        note={skipped() > 0 ? `${plural(skipped(), "kept page")} skipped` : undefined}
        askFirst={props.askFirst}
        onClear={clear}
        onDelete={remove}
      />

      <Show
        when={scope().length > 0}
        fallback={<p class="py-10 text-center text-muted">No history on this day.</p>}
      >
        <For each={groups()}>
          {(group) => (
            <section class="flex flex-col gap-3">
              <Show when={props.searching}>
                <h2 class="text-sm font-semibold text-muted">{dayTitle(group.key)}</h2>
              </Show>
              <For each={group.hours}>
                {(hour) => {
                  const urls = (): readonly string[] => pick(hour.entries, ALL).urls;
                  return (
                    <section
                      id={props.searching ? undefined : `hour-${String(hour.hour)}`}
                      class="scroll-mt-20 rounded-panel border border-border bg-surface p-2"
                    >
                      <div class="flex items-center gap-3 px-3 pt-1.5 pb-2">
                        <TriCheckbox
                          label={hourLabel(hour.hour)}
                          class="select-hour tabular-nums"
                          state={stateOf(urls(), selected())}
                          onChange={() => toggleBulk(hour.entries, ALL)}
                        />
                        <span class="text-xs text-muted">
                          {plural(hour.entries.length, "page")}
                        </span>
                      </div>
                      <ul class="flex flex-col">
                        <For each={hour.entries}>
                          {(entry) => (
                            <Row
                              entry={entry}
                              hops={props.hops.get(entry.url) ?? []}
                              selected={selected().has(entry.url)}
                              kept={keepStatus(entry.url, props.rules) !== "not-kept"}
                              onToggle={(url, shift) =>
                                setSelection(clickItem(order(), selection(), url, shift))
                              }
                            />
                          )}
                        </For>
                      </ul>
                    </section>
                  );
                }}
              </For>
            </section>
          )}
        </For>
      </Show>

      <Show when={props.searching && totalMatches() > limit()}>
        <button
          type="button"
          class="h-9 self-center rounded-control border border-border bg-surface px-4 hover:bg-sel"
          onClick={() => setLimit((value) => value + PAGE_SIZE)}
        >
          Show more
        </button>
      </Show>
      <Show when={!props.searching ? prev() : null}>
        {(key) => (
          <button
            type="button"
            id="end-previous-day"
            class="inline-flex h-10 items-center gap-2 self-center rounded-control border border-border bg-surface px-4 hover:bg-sel"
            onClick={() => setDay(key())}
          >
            <Icon name="left" class="text-faint" />
            Go to {dayTitle(key())}
          </button>
        )}
      </Show>
    </div>
  );
}
