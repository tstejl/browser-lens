import { EmptyState } from "../ui/empty-state";
import { doneText } from "./confirm-text";
import { showToast } from "../ui/toast";
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import initSqlJs, { type SqlJsStatic } from "sql.js";
import wasmUrl from "sql.js/dist/sql-wasm-browser.wasm?url";
import type { HiddenEntry } from "../deep-scan/hidden-entries";
import { scanHistoryFile, type ScanResult } from "../deep-scan/read-history";
import { hasVisibleVisits } from "../cascade/lookups";
import { deleteFromHistory } from "../deletion/delete-from-history";
import { isKept, parseKeepList, type KeepRule } from "../keep-list";
import { loadSettings } from "../settings";
import { matches, parseQuery } from "./query";
import { fmt } from "./format";
import { TriCheckbox, type CheckState } from "../ui/checkbox";
import { Expand } from "../ui/expand";
import { foldAway, rowsFor } from "../ui/fold-away";
import { Icon, type IconName } from "../ui/icons";
import { SelectionBar, SelectionSummary, type ConfirmFact } from "../ui/selection-bar";
import { StickyBar } from "../ui/sticky-bar";
import { createSearch, SearchButton, SearchRow } from "./search-box";
import { createFilters, FilterButton, FilterRow, type FilterType } from "../ui/filter-row";
import { activeCount, applyFilters, narrowedBy } from "./filters";
import { trackerParams } from "./trackers";
import { clickItem, EMPTY_SELECTION, toggleAll, type Selection } from "./selection";
import { UrlLine } from "./url-line";

const PAGE_SIZE = 500;

type HiddenType = "hops" | "trackers" | "embedded";
const FILTER_TYPES: readonly FilterType<HiddenType>[] = [
  { id: "hops", label: "Redirects", icon: "hop", tone: "text-hop" },
  { id: "trackers", label: "Trackers", icon: "tag", tone: "text-tracker" },
  { id: "embedded", label: "Embedded", icon: "layers", tone: "text-faint" }
];

/** What a hidden entry is, in the filter's terms. Search keywords count as hops. */
function hiddenTypes(entry: HiddenEntry): Set<HiddenType> {
  const types = new Set<HiddenType>();
  for (const reason of entry.reasons) types.add(reason === "embedded page" ? "embedded" : "hops");
  if (trackerParams(entry.url).length > 0) types.add("trackers");
  return types;
}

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

/** Whether a drag carries files, as opposed to text or a link from the page. */
function hasFile(event: DragEvent): boolean {
  return event.dataTransfer?.types.includes("Files") === true;
}

/** Lets a dragged file be dropped anywhere on the page. */
function allowFileDrop(event: DragEvent): void {
  if (hasFile(event)) event.preventDefault();
}

let sqlPromise: Promise<SqlJsStatic> | null = null;
function loadSql(): Promise<SqlJsStatic> {
  sqlPromise ??= initSqlJs({ locateFile: () => wasmUrl });
  return sqlPromise;
}

type Protection = "kept" | "visible" | null;

function protectionOf(entry: HiddenEntry, rules: readonly KeepRule[]): Protection {
  if (isKept(entry.url, rules)) return "kept";
  if (entry.visibleVisits > 0) return "visible";
  return null;
}

/** Why selecting all leaves an entry out, in a plain sentence under its address. */
type TagId = "hop" | "keyword" | "embedded" | "trackers" | "visible" | "kept";

/** The short tags on a hidden entry, each with the one sentence the legend and its hover give. */
const TAGS: Record<TagId, { label: string; icon: IconName; tone: string; about: string }> = {
  hop: {
    label: "Redirect",
    icon: "hop",
    tone: "text-hop",
    about: "A page the browser passed through on the way to another page."
  },
  keyword: {
    label: "Search keyword",
    icon: "search",
    tone: "text-faint",
    about: "Typed into the address bar as a site search."
  },
  embedded: {
    label: "Embedded",
    icon: "layers",
    tone: "text-faint",
    about: "Loaded inside another page, never opened by you."
  },
  trackers: {
    label: "Trackers",
    icon: "tag",
    tone: "text-tracker",
    about: "The address carries tracking parameters."
  },
  visible: {
    label: "In history",
    icon: "clock",
    tone: "text-faint",
    about: "Also in your normal history. Selecting all skips it."
  },
  kept: {
    label: "Kept",
    icon: "pin",
    tone: "text-keep",
    about: "Matches your keep list. Selecting all skips it."
  }
};
const TAG_ORDER: readonly TagId[] = ["hop", "keyword", "embedded", "trackers", "visible", "kept"];

const tag =
  "inline-flex h-5 items-center gap-1 rounded-chip border border-border px-1.5 whitespace-nowrap text-muted";

function entryTags(entry: HiddenEntry, protection: Protection): TagId[] {
  const tags = new Set<TagId>();
  for (const reason of entry.reasons) {
    tags.add(reason === "embedded page" ? "embedded" : reason === "keyword" ? "keyword" : "hop");
  }
  if (trackerParams(entry.url).length > 0) tags.add("trackers");
  if (protection !== null) tags.add(protection);
  return TAG_ORDER.filter((id) => tags.has(id));
}

/** The Tags button in the list header: one line for each tag a row can carry. */
function TagLegend(): JSX.Element {
  const [open, setOpen] = createSignal(false);
  let root: HTMLDivElement | undefined;
  const onPointer = (event: PointerEvent): void => {
    if (open() && root !== undefined && !root.contains(event.target as Node)) setOpen(false);
  };
  onSettled(() => {
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  });
  return (
    <div class="relative" ref={(el) => (root = el)}>
      <button
        type="button"
        id="tag-legend"
        aria-expanded={open() ? "true" : "false"}
        class={[
          "inline-flex h-7 items-center gap-1.5 rounded-control px-2 text-sm text-muted transition-colors duration-150 ease-out hover:bg-sel hover:text-fg",
          open() ? "bg-sel text-fg" : ""
        ]}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
      >
        <Icon name="info" size={15} />
        Tags
      </button>
      <Show when={open()}>
        <div class="pop-in absolute top-9 right-0 z-30 flex w-110 flex-col gap-2.5 rounded-row border border-border bg-raised p-4 shadow-raised">
          <h2 class="text-sm font-semibold">What the tags mean</h2>
          <For each={TAG_ORDER}>
            {(id) => (
              <div class="flex items-start gap-3 text-sm">
                <span class="w-32 shrink-0">
                  <span class={`${tag} text-xs`}>
                    <Icon name={TAGS[id].icon} size={13} class={TAGS[id].tone} />
                    {TAGS[id].label}
                  </span>
                </span>
                <span class="text-muted">{TAGS[id].about}</span>
              </div>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}

function plural(count: number, one: string, many = `${one}s`): string {
  return `${String(count)} ${count === 1 ? one : many}`;
}

function formatWhen(time: number): string {
  if (time === 0) return "";
  return fmt().when(time);
}

function stateOf(urls: readonly string[], selected: ReadonlySet<string>): CheckState {
  const hits = urls.filter((url) => selected.has(url)).length;
  if (hits === 0) return "none";
  return hits === urls.length ? "all" : "some";
}

const plainButton =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-control border border-border bg-surface px-3 text-fg transition-colors duration-150 ease-out hover:bg-sel";

/** Where each browser keeps its History file, for the help under the file picker. */
function WhereIsTheFile(): JSX.Element {
  const [open, setOpen] = createSignal(false);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open() ? "true" : "false"}
        class="where-file inline-flex items-center gap-1.5 text-muted hover:text-fg"
        onClick={() => setOpen((value) => !value)}
      >
        <Icon
          name="right"
          size={14}
          class={`transition-transform duration-150 ease-out ${open() ? "rotate-90" : ""}`}
        />
        Where is the History file?
      </button>
      <Expand open={open()}>
        <p class="mt-2 text-muted">
          Paste the path into the file picker's name box. If the browser won't let it be read while
          it runs, copy the file somewhere else and choose the copy.
        </p>
        <ul class="mt-3 flex flex-col gap-1.5 text-xs">
          <For each={PROFILE_PATHS}>
            {(entry) => (
              <li class="flex gap-4">
                <span class="w-24 shrink-0 font-medium">{entry[0]}</span>
                <span class="min-w-0 font-mono break-all text-muted">{entry[1]}</span>
              </li>
            )}
          </For>
        </ul>
        <p class="mt-2 text-xs text-muted">
          Other profiles use their folder name instead of Default.
        </p>
      </Expand>
    </div>
  );
}

/**
 * Hidden entries: reads a copy of the browser's History file (Deep Scan) to list the URLs
 * Chromium keeps out of its history list, and deletes them through the browser.
 */
export function DeepScanView(props: { askFirst: boolean }) {
  const [scan, setScan] = createSignal<ScanResult | null>(null);
  const [loadedFile, setFile] = createSignal<{ name: string; loadedAt: number } | null>(null);
  const [rules, setRules] = createSignal<readonly KeepRule[]>([]);
  const [error, setError] = createSignal("");
  const [busy, setBusy] = createSignal(false);
  const [query, setQuery] = createSignal("");
  const [limit, setLimit] = createSignal(PAGE_SIZE);
  const [selection, setSelection] = createSignal<Selection>(EMPTY_SELECTION);
  const [removed, setRemoved] = createSignal<ReadonlySet<string>>(new Set());
  const [dragging, setDragging] = createSignal(false);
  const filterState = createFilters<HiddenType>();
  const search = createSearch({
    value: query,
    onInput: (value) => {
      setQuery(value);
      setLimit(PAGE_SIZE);
    }
  });
  const filters = filterState.filters;
  const toggleFilters = (): void => {
    filterState.toggle();
    setLimit(PAGE_SIZE);
  };

  const parsed = createMemo(() => parseQuery(query()));
  const filtered = createMemo(() => {
    const result = scan();
    const q = parsed();
    if (result === null || !q.ok) return [];
    const gone = removed();
    const found = result.entries.filter(
      (entry) =>
        !gone.has(entry.url) &&
        matches(
          {
            url: entry.url,
            title: entry.title,
            lastVisitTime: entry.lastHiddenVisit,
            visitCount: entry.hiddenVisits,
            typedCount: 0
          },
          q.terms
        )
    );
    return applyFilters(
      found,
      filters(),
      hiddenTypes,
      (entry) => entry.lastHiddenVisit,
      Date.now()
    );
  });
  const shown = createMemo(() => filtered().slice(0, limit()));
  const order = createMemo(() => shown().map((entry) => entry.url));
  /** Rows "All shown" may pick: not protected. */
  const selectable = createMemo(() =>
    shown()
      .filter((entry) => protectionOf(entry, rules()) === null)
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
  const selectedKept = (): number => {
    const keepRules = rules();
    return selectedUrls().filter((url) => isKept(url, keepRules)).length;
  };
  const confirmFacts = (): ConfirmFact[] => [
    ...(selectedKept() > 0
      ? [
          {
            icon: "pin" as const,
            tone: "text-keep",
            text: `${String(selectedKept())} on your keep list`
          }
        ]
      : []),
    ...(selectedAlsoVisible() > 0
      ? [
          {
            icon: "clock" as const,
            tone: "text-faint",
            text: `${String(selectedAlsoVisible())} also ${selectedAlsoVisible() === 1 ? "goes" : "go"} from your history`
          }
        ]
      : []),
    { icon: "info", tone: "text-faint", text: "This can't be undone" }
  ];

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
      setFile({ name: file.name, loadedAt: Date.now() });
      setSelection(EMPTY_SELECTION);
      setRemoved(new Set<string>());
      setLimit(PAGE_SIZE);
    } catch (caught: unknown) {
      setScan(null);
      setFile(null);
      setError(
        caught instanceof Error
          ? `Couldn't read the file: ${caught.message}`
          : "Couldn't read the file."
      );
    } finally {
      setBusy(false);
    }
  };

  // While a file is dragged over the window, the file card opens into a large drop zone, and a
  // drop anywhere on the page loads the file. dragenter and dragleave fire for every element
  // crossed, so a counter tells when the drag has really left the window.
  onSettled(() => {
    let depth = 0;
    const enter = (event: DragEvent): void => {
      if (!hasFile(event)) return;
      depth += 1;
      setDragging(true);
    };
    const leave = (event: DragEvent): void => {
      if (!hasFile(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragging(false);
    };
    const drop = (event: DragEvent): void => {
      if (!hasFile(event)) return;
      event.preventDefault();
      depth = 0;
      setDragging(false);
      onFile(event.dataTransfer?.files[0]).then(
        () => undefined,
        () => undefined
      );
    };
    globalThis.addEventListener("dragenter", enter);
    globalThis.addEventListener("dragleave", leave);
    globalThis.addEventListener("dragover", allowFileDrop);
    globalThis.addEventListener("drop", drop);
    return () => {
      globalThis.removeEventListener("dragenter", enter);
      globalThis.removeEventListener("dragleave", leave);
      globalThis.removeEventListener("dragover", allowFileDrop);
      globalThis.removeEventListener("drop", drop);
    };
  });

  const deleteSelected = async (): Promise<void> => {
    const urls = selectedUrls();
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
    const done = doneText(
      { pages: urls.filter((_, index) => left[index] === 0).length, hiddenHops: 0 },
      { one: "hidden entry", many: "hidden entries" }
    );
    showToast(done.title, done.detail);
    await foldAway(
      rowsFor(
        "data-row",
        [...gone].filter((url) => !removed().has(url))
      )
    );
    setRemoved(gone);
    setSelection(EMPTY_SELECTION);
  };

  return (
    <div id="deep-scan" class="flex flex-col gap-4">
      <section class="flex flex-col gap-4 rounded-panel border border-border bg-surface p-5">
        <div class="flex items-center gap-2">
          <h1 class="text-base font-semibold">Hidden entries</h1>
          <span
            class="inline-flex text-faint"
            title="The browser keeps redirects and embedded pages out of its history list. This page finds them in a copy of the History file; deleting still goes through the browser."
            aria-label="About hidden entries"
          >
            <Icon name="info" size={15} />
          </span>
        </div>
        <div id="scan-file" class="flex items-center gap-3">
          <Show
            when={loadedFile()}
            fallback={
              <div class="flex-1">
                <div class="font-medium">Choose your History file</div>
                <div class="text-muted">Read on this device and never changed.</div>
              </div>
            }
          >
            {(loaded) => (
              <>
                <Icon name="check" size={20} class="text-keep" />
                <div class="min-w-0 flex-1">
                  <div class="font-medium break-all">{loaded().name}</div>
                  <div class="text-muted">Loaded at {fmt().time(loaded().loadedAt)}</div>
                </div>
              </>
            )}
          </Show>
          <label class={[plainButton, "relative cursor-pointer", { "opacity-40": busy() }]}>
            <Icon name="scan" class="text-faint" />
            {busy() ? "Reading" : loadedFile() === null ? "Choose file" : "Choose another file"}
            <input
              type="file"
              id="history-file"
              class="absolute inset-0 cursor-pointer opacity-0"
              disabled={busy()}
              onChange={(event) => void onFile(event.currentTarget.files?.[0])}
            />
          </label>
        </div>
        <Expand open={dragging()}>
          <div
            id="drop-zone"
            class="flex h-48 flex-col items-center justify-center gap-2.5 rounded-row border-2 border-dashed border-accent bg-accent-soft text-accent"
          >
            <Icon name="upload" size={30} />
            <div class="text-base font-semibold">Drop your History file</div>
            <div class="text-muted">Anywhere on this page works</div>
          </div>
        </Expand>
        <Show when={error() !== ""}>
          <p class="text-danger">{error()}</p>
        </Show>
        <Show when={loadedFile() === null}>
          <WhereIsTheFile />
        </Show>
      </section>

      <Show when={scan()}>
        {(result) => (
          <>
            <StickyBar
              status={
                <SelectionSummary
                  active={selectedUrls().length > 0}
                  head={`${plural(selectedUrls().length, "hidden entry", "hidden entries")} selected`}
                />
              }
              searchOpen={search.open()}
              searchRow={
                <SearchRow
                  value={query()}
                  onInput={(value) => {
                    setQuery(value);
                    setLimit(PAGE_SIZE);
                  }}
                  onClose={search.close}
                  label="Search hidden entries"
                  sites={[]}
                  placeholder="Search titles and addresses"
                />
              }
              rowOpen={filterState.open()}
              row={
                <div
                  onKeyDown={(event) => {
                    if (event.key === "Escape") toggleFilters();
                  }}
                >
                  <FilterRow
                    types={FILTER_TYPES}
                    filters={filterState.shown()}
                    onChange={(value) => {
                      filterState.set(value);
                      setLimit(PAGE_SIZE);
                    }}
                  />
                </div>
              }
            >
              <SearchButton open={search.open()} onToggle={search.toggle} />
              <FilterButton
                open={filterState.open()}
                filters={filters()}
                onToggle={toggleFilters}
              />
              <SelectionBar
                count={selectedUrls().length}
                askFirst={props.askFirst}
                confirmTitle={`Delete ${plural(selectedUrls().length, "hidden entry", "hidden entries")}?`}
                confirmFacts={confirmFacts()}
                onClear={() => setSelection(EMPTY_SELECTION)}
                onDelete={deleteSelected}
              />
            </StickyBar>
            <Show when={!parsed().ok}>
              <p class="px-1 text-danger">Invalid regex in search</p>
            </Show>
            <div class="rounded-panel border border-border bg-surface p-2">
              <div class="flex items-center gap-3 px-3 py-2">
                <TriCheckbox
                  id="scan-select-all"
                  label="All shown"
                  state={stateOf(selectable(), selection().selected)}
                  onChange={() => setSelection(toggleAll(selection(), selectable()))}
                />
                <span class="flex-1 text-sm text-faint">
                  {plural(selectable().length, "entry", "entries")}
                  <Show when={narrowedBy(query().trim() !== "", activeCount(filters()) > 0)}>
                    {(label) => ` ${label().toLowerCase()}`}
                  </Show>
                </span>
                <p id="scan-summary" class="flex gap-3 text-sm">
                  <span class="font-medium">{String(result().entries.length)} found</span>
                  <span class="text-muted">{String(removed().size)} deleted</span>
                </p>
                <TagLegend />
              </div>
              <Show when={filtered().length === 0 && parsed().ok}>
                <EmptyState
                  icon={result().entries.length === removed().size ? "check" : "search"}
                  text={
                    result().entries.length === removed().size
                      ? "Nothing hidden left in this file."
                      : "No hidden entries match."
                  }
                />
              </Show>
              <ul class="entries flex flex-col">
                <For each={shown()}>
                  {(entry) => {
                    const protection = (): Protection => protectionOf(entry, rules());
                    const isSelected = (): boolean => selection().selected.has(entry.url);
                    return (
                      <li
                        data-row={entry.url}
                        data-selected={isSelected() ? "" : undefined}
                        class={[
                          "entry flex items-start gap-3 rounded-row px-3 py-2 transition-colors duration-150 ease-out",
                          isSelected() ? "bg-sel" : "hover:bg-line"
                        ]}
                      >
                        <input
                          type="checkbox"
                          aria-label="Select"
                          class="mt-1 size-4 accent-accent"
                          checked={isSelected()}
                          onClick={(event) =>
                            setSelection(clickItem(order(), selection(), entry.url, event.shiftKey))
                          }
                        />
                        <div class="min-w-0 flex-1">
                          <UrlLine url={entry.url} primary />
                          <Show when={entry.ledTo[0]}>
                            {(first) => (
                              <div class="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-muted">
                                <span class="shrink-0">Led to</span>
                                <span class="min-w-0 flex-1">
                                  <UrlLine url={first()} />
                                </span>
                                <Show when={entry.ledTo.length > 1}>
                                  <span class="shrink-0 text-faint">
                                    and {String(entry.ledTo.length - 1)} more
                                  </span>
                                </Show>
                              </div>
                            )}
                          </Show>
                          <div class="tags mt-1 flex flex-wrap gap-1.5 text-xs">
                            <For each={entryTags(entry, protection())}>
                              {(item) => (
                                <span class={tag} title={TAGS[item].about}>
                                  <Icon name={TAGS[item].icon} size={13} class={TAGS[item].tone} />
                                  {TAGS[item].label}
                                </span>
                              )}
                            </For>
                          </div>
                        </div>
                        <div class="flex shrink-0 flex-col items-end pt-px text-xs text-muted tabular-nums">
                          <span>{formatWhen(entry.lastHiddenVisit)}</span>
                          <span class="text-faint">{plural(entry.hiddenVisits, "visit")}</span>
                        </div>
                      </li>
                    );
                  }}
                </For>
              </ul>
            </div>
            <Show when={filtered().length > limit()}>
              <button
                type="button"
                class={[plainButton, "self-center"]}
                onClick={() => setLimit((value) => value + PAGE_SIZE)}
              >
                Show more
              </button>
            </Show>
          </>
        )}
      </Show>
    </div>
  );
}
