import { EmptyState } from "../ui/empty-state";
import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { cascadeLookups } from "../cascade/lookups";
import { deleteFromHistory } from "../deletion/delete-from-history";
import type { KeepRule } from "../keep-list";
import type { LedgerDb } from "../ledger/ledger-db";
import { Expand } from "../ui/expand";
import { fadeWhenClipped } from "../ui/fade-line";
import { foldAway, rowsFor } from "../ui/fold-away";
import { Icon } from "../ui/icons";
import { SelectionBar, SelectionSummary, type ConfirmFact } from "../ui/selection-bar";
import { StickyBar } from "../ui/sticky-bar";
import { keepStatus, pickGroups } from "./bulk";
import { confirmText, doneText } from "./confirm-text";
import { showToast } from "../ui/toast";
import { createHiddenHopCount } from "./hidden-hops";
import { fmt } from "./format";
import type { HistoryEntry } from "./query";
import { clickItem, EMPTY_SELECTION, type Selection } from "./selection";
import { UrlLine } from "./url-line";
import { trackerParams } from "./trackers";

/** Rows rendered at first; "Show more" adds this many again. */
const ROWS_PER_BATCH = 200;

/** A group of history pages that is selected and deleted as one: a domain or a session. */
export interface PageGroup {
  readonly id: string;
  readonly title: string;
  /** One line under the title, such as when the group was visited. */
  readonly detail: string;
  readonly entries: readonly HistoryEntry[];
  /** Hidden hops the Ledger holds for the group's pages. */
  readonly hiddenHops: number;
}

function plural(count: number, one: string, many = `${one}s`): string {
  return `${String(count)} ${count === 1 ? one : many}`;
}

function initial(title: string): string {
  return (title.replace(/^www\./u, "")[0] ?? "?").toUpperCase();
}

const rowClass = "flex min-w-0 flex-1 items-center gap-3 rounded-row py-2.5 pr-3 text-left";

/** Pages listed under an opened group row. */
const PAGES_SHOWN = 10;

function GroupPages(props: {
  entries: readonly HistoryEntry[];
  onShowAll: () => void;
}): JSX.Element {
  const newest = createMemo(() =>
    props.entries.toSorted((a, b) => b.lastVisitTime - a.lastVisitTime).slice(0, PAGES_SHOWN)
  );
  return (
    <div class="group-pages ml-16 flex flex-col gap-1 border-l border-border pr-3 pb-3 pl-4">
      <For each={newest()}>
        {(entry) => (
          <div class="flex items-start gap-3">
            <span
              class={[
                "shrink-0 pt-px text-xs whitespace-nowrap text-muted tabular-nums",
                fmt().twelveHour ? "w-32" : "w-24"
              ]}
            >
              {fmt().when(entry.lastVisitTime)}
            </span>
            <a
              href={entry.url}
              target="_blank"
              rel="noreferrer"
              class="min-w-0 flex-1 hover:underline"
              title={entry.title === "" ? entry.url : entry.title}
            >
              <span class="fade-line block" ref={fadeWhenClipped}>
                {entry.title === "" ? entry.url : entry.title}
              </span>
              <UrlLine url={entry.url} />
            </a>
          </div>
        )}
      </For>
      <button
        type="button"
        class="show-all mt-1 inline-flex items-center gap-1 self-start text-sm text-muted hover:text-fg hover:underline"
        onClick={() => props.onShowAll()}
      >
        {props.entries.length > PAGES_SHOWN
          ? `Open all ${String(props.entries.length)} pages in History`
          : "Open in History"}
        <Icon name="right" size={14} />
      </button>
    </div>
  );
}

/**
 * A list of page groups with the shared selection bar: select groups (shift-click for a range),
 * then Delete removes their pages, except clean keep-list pages, as selecting a day does. Deleted
 * groups disappear.
 */
export function GroupView(props: {
  /** Element id of the list, e.g. "domains". */
  id: string;
  title: string;
  /** One plain sentence behind an info icon next to the title. */
  about?: string;
  /** Singular noun for a group, e.g. "domain". */
  noun: string;
  groups: readonly PageGroup[];
  /**
   * Changes when history is read again. Groups deleted here stay hidden until then, even if a
   * kept page leaves part of one behind, so a deleted row never comes back on its own.
   */
  loadedAt: number;
  db: LedgerDb;
  rules: readonly KeepRule[];
  askFirst: boolean;
  cascade: boolean;
  /**
   * Makes each row open and close a list of the group's newest pages, with a link to all of
   * them in History.
   */
  onShowAll?: (group: PageGroup) => void;
}): JSX.Element {
  const [selection, setSelection] = createSignal<Selection>(EMPTY_SELECTION);
  const [removed, setRemoved] = createSignal<ReadonlySet<string>>(new Set());
  const [limit, setLimit] = createSignal(ROWS_PER_BATCH);
  const [open, setOpen] = createSignal<ReadonlySet<string>>(new Set());
  const toggleOpen = (id: string): void => {
    const next = new Set(open());
    if (!next.delete(id)) next.add(id);
    setOpen(next);
  };
  createEffect(
    () => props.loadedAt,
    () => {
      setRemoved(new Set<string>());
      setSelection(EMPTY_SELECTION);
    },
    { defer: true }
  );

  const visible = createMemo(() => props.groups.filter((group) => !removed().has(group.id)));
  const shown = createMemo(() => visible().slice(0, limit()));
  const order = createMemo(() => shown().map((group) => group.id));
  const selectedIds = (): ReadonlySet<string> => selection().selected;
  const picked = createMemo(() => pickGroups(visible(), selectedIds(), props.rules));

  const hiddenHops = createHiddenHopCount({
    db: props.db,
    rules: () => props.rules,
    cascade: () => props.cascade,
    pages: () => picked().urls
  });

  const summarySub = (): string | undefined => {
    const parts = [
      plural(picked().urls.length, "page"),
      hiddenHops() > 0 ? `plus ${plural(hiddenHops(), "redirect")}` : null,
      picked().skippedKept > 0 ? `${plural(picked().skippedKept, "kept page")} skipped` : null
    ].filter((part) => part !== null);
    const text = parts.join(", ");
    return text.charAt(0).toUpperCase() + text.slice(1);
  };

  const confirm = createMemo(() => {
    const urls = picked().urls;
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

  const deleteSelected = async (): Promise<void> => {
    const ids = [...selectedIds()];
    const hops = hiddenHops();
    const result = await deleteFromHistory(
      picked().urls,
      "user-selected",
      cascadeLookups(props.db, props.rules)
    );
    const done = doneText({ pages: result.allowed.length, hiddenHops: hops });
    showToast(done.title, done.detail);
    await foldAway(rowsFor("data-group", ids));
    setRemoved(new Set([...removed(), ...ids]));
    setSelection(EMPTY_SELECTION);
  };

  return (
    <div class="flex flex-col gap-4">
      <StickyBar
        status={
          <SelectionSummary
            active={selectedIds().size > 0}
            head={`${plural(selectedIds().size, props.noun)} selected`}
            sub={summarySub()}
          />
        }
      >
        <div class="flex shrink-0 items-center gap-2 px-1">
          <span class="text-base font-semibold">{props.title}</span>
          <Show when={props.about}>
            {(about) => (
              <span title={about()} aria-label={about()} class="inline-flex text-faint">
                <Icon name="info" size={15} />
              </span>
            )}
          </Show>
          <span class="text-sm text-faint">{plural(visible().length, props.noun)}</span>
        </div>
        <SelectionBar
          count={picked().urls.length}
          active={selectedIds().size > 0}
          askFirst={props.askFirst}
          confirmTitle={confirm().title}
          confirmFacts={confirm().facts}
          onClear={() => setSelection(EMPTY_SELECTION)}
          onDelete={deleteSelected}
        />
      </StickyBar>

      <Show
        when={visible().length > 0}
        fallback={<EmptyState icon="clock" text="Nothing in your history yet." />}
      >
        <ul id={props.id} class="flex flex-col rounded-panel border border-border bg-surface p-2">
          <For each={shown()}>
            {(group) => {
              const isSelected = (): boolean => selectedIds().has(group.id);
              const isOpen = (): boolean => open().has(group.id);
              const summary = (): JSX.Element => (
                <>
                  <span class="inline-flex size-6 shrink-0 items-center justify-center rounded-chip bg-line text-xs font-semibold text-muted">
                    {initial(group.title)}
                  </span>
                  <span class="min-w-0 flex-1">
                    <span
                      class="fade-line block font-medium"
                      ref={fadeWhenClipped}
                      title={group.title}
                    >
                      {group.title}
                    </span>
                    <span class="block text-xs text-muted">{group.detail}</span>
                  </span>
                  <span class="flex shrink-0 items-center gap-4 text-xs text-muted tabular-nums">
                    <span>{plural(group.entries.length, "page")}</span>
                    <Show when={group.hiddenHops > 0}>
                      <span class="inline-flex items-center gap-1">
                        <Icon name="hop" size={14} class="text-hop" />
                        {plural(group.hiddenHops, "redirect")}
                      </span>
                    </Show>
                    <Show when={props.onShowAll}>
                      <Icon
                        name="down"
                        size={16}
                        class={`text-faint transition-transform duration-150 ease-out ${isOpen() ? "rotate-180" : ""}`}
                      />
                    </Show>
                  </span>
                </>
              );
              return (
                <li
                  data-group={group.id}
                  data-selected={isSelected() ? "" : undefined}
                  class={[
                    "group-row flex flex-col rounded-row transition-colors duration-150 ease-out",
                    isSelected() ? "bg-sel" : "hover:bg-line"
                  ]}
                >
                  <div class="flex items-center gap-3 pl-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${group.title}`}
                      class="size-4 accent-accent"
                      checked={isSelected()}
                      onClick={(event) =>
                        setSelection(clickItem(order(), selection(), group.id, event.shiftKey))
                      }
                    />
                    <Show when={props.onShowAll} fallback={<div class={rowClass}>{summary()}</div>}>
                      <button
                        type="button"
                        aria-expanded={isOpen() ? "true" : "false"}
                        class={`show-group ${rowClass}`}
                        onClick={() => toggleOpen(group.id)}
                      >
                        {summary()}
                      </button>
                    </Show>
                  </div>
                  <Expand open={isOpen()}>
                    <GroupPages
                      entries={group.entries}
                      onShowAll={() => props.onShowAll?.(group)}
                    />
                  </Expand>
                </li>
              );
            }}
          </For>
        </ul>
        <Show when={visible().length > limit()}>
          <button
            type="button"
            class="self-center rounded-control border border-border px-3 py-1.5 hover:bg-sel"
            onClick={() => setLimit((value) => value + ROWS_PER_BATCH)}
          >
            Show more
          </button>
        </Show>
      </Show>
    </div>
  );
}
