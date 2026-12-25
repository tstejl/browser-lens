import type { JSX } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import {
  activeCount,
  AGE_PRESETS,
  ANY_AGE,
  noFilters,
  type Age,
  type Filters
} from "../history/filters";
import { t } from "../i18n";
import { Icon, type IconName } from "./icons";

/** The types a filter row can offer; the catalogs name them under `filter`. */
type TypeId = "ordinary" | "hops" | "trackers" | "embedded";

export interface FilterType<T extends TypeId> {
  readonly id: T;
  readonly icon: IconName;
  /** Tailwind text color class for the icon, e.g. "text-hop". */
  readonly tone: string;
}

/**
 * The state behind a Filter button and its row. Closing the row clears the filters at once, so
 * nothing filters while the row is hidden; the row itself keeps showing the old choices while it
 * folds shut, so its controls don't flip mid-animation.
 */
export function createFilters<T extends string>(): {
  open: () => boolean;
  filters: () => Filters<T>;
  /** What the row shows: the filters, frozen while the row closes. */
  shown: () => Filters<T>;
  set: (filters: Filters<T>) => void;
  toggle: () => void;
} {
  const [open, setOpen] = createSignal(false);
  const [filters, setFilters] = createSignal<Filters<T>>(noFilters<T>());
  const [shown, setShown] = createSignal<Filters<T>>(noFilters<T>());
  const set = (value: Filters<T>): void => {
    setFilters(value);
    setShown(value);
  };
  const toggle = (): void => {
    if (open()) setFilters(noFilters<T>());
    else set(noFilters<T>());
    setOpen(!open());
  };
  return { open, filters, shown, set, toggle };
}

/**
 * The Filter button beside search. It opens the filter row; pressed again it closes the row and
 * clears the filters. A count shows how many filters are on.
 */
export function FilterButton<T extends string>(props: {
  open: boolean;
  filters: Filters<T>;
  onToggle: () => void;
}): JSX.Element {
  const count = (): number => activeCount(props.filters);
  return (
    <button
      type="button"
      id="filter-toggle"
      aria-expanded={props.open ? "true" : "false"}
      aria-controls="filter-row"
      title={props.open ? t().filter.closeHint : t().filter.openHint}
      class={[
        "inline-flex h-9 shrink-0 items-center gap-2 rounded-control border px-3 text-fg transition-colors duration-150 ease-out hover:bg-sel active:scale-97",
        props.open || count() > 0 ? "border-accent bg-sel" : "border-border bg-surface"
      ]}
      onClick={() => props.onToggle()}
    >
      <Icon name="filter" size={16} />
      {t().filter.open}
      <Show when={count() > 0}>
        <span class="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-xs font-semibold text-accent-fg">
          {count()}
        </span>
      </Show>
    </button>
  );
}

const toggle =
  "inline-flex h-8 shrink-0 items-center gap-2 rounded-control border px-2 text-sm transition-colors duration-150 ease-out";

/**
 * One row of filters under the sticky bar: Type (several may be on) and Older than (one choice:
 * a preset, pressed again to go back to any age, or a day). Reset shows only while a filter is on.
 */
export function FilterRow<T extends TypeId>(props: {
  types: readonly FilterType<T>[];
  filters: Filters<T>;
  onChange: (filters: Filters<T>) => void;
}): JSX.Element {
  const flip = (id: T): void => {
    const types = new Set(props.filters.types);
    if (types.has(id)) types.delete(id);
    else types.add(id);
    props.onChange({ ...props.filters, types });
  };
  const setAge = (age: Age): void => props.onChange({ ...props.filters, age });
  // Pressing the chosen preset again goes back to any age.
  const isAge = (months: number): boolean =>
    props.filters.age.kind === "months" && props.filters.age.months === months;
  const day = (): string => (props.filters.age.kind === "before" ? props.filters.age.day : "");
  return (
    <div id="filter-row" class="flex flex-wrap items-center gap-x-2 gap-y-2 py-2 text-sm">
      {/* Each label stays on the same line as its control: the row wraps between the two
          groups, never inside one. */}
      <div class="flex items-center gap-2">
        <span class="font-semibold text-muted" id="filter-type-label">
          {t().filter.type}
        </span>
        <div class="flex gap-2" role="group" aria-labelledby="filter-type-label">
          <For each={props.types}>
            {(type) => {
              const on = (): boolean => props.filters.types.has(type.id);
              return (
                <button
                  type="button"
                  id={`filter-type-${type.id}`}
                  aria-pressed={on() ? "true" : "false"}
                  class={[
                    toggle,
                    on()
                      ? "border-accent bg-accent-soft font-medium text-fg"
                      : "border-border text-muted hover:bg-sel hover:text-fg"
                  ]}
                  onClick={() => flip(type.id)}
                >
                  <Icon name={type.icon} size={16} class={type.tone} />
                  {t().filter[type.id]}
                </button>
              );
            }}
          </For>
        </div>
      </div>
      {/* Only when both groups share one line. */}
      <span class="mx-1 hidden h-6 w-px bg-border xl:block" aria-hidden="true" />
      <div class="flex items-center gap-2">
        <span class="font-semibold text-muted" id="filter-age-label">
          {t().filter.olderThan}
        </span>
        <div
          class="flex overflow-hidden rounded-control border border-border"
          role="radiogroup"
          aria-labelledby="filter-age-label"
        >
          <For each={AGE_PRESETS}>
            {(months, index) => (
              <button
                type="button"
                role="radio"
                id={`filter-age-${String(months)}`}
                aria-checked={isAge(months) ? "true" : "false"}
                class={[
                  "h-8 px-2 whitespace-nowrap transition-colors duration-150 ease-out",
                  index() > 0 ? "border-l border-border" : "",
                  isAge(months)
                    ? "bg-sel font-medium text-fg"
                    : "text-muted hover:bg-line hover:text-fg"
                ]}
                onClick={() => setAge(isAge(months) ? ANY_AGE : { kind: "months", months })}
              >
                {t().filter.months(months)}
              </button>
            )}
          </For>
        </div>
        <label
          class={[
            "inline-flex h-8 items-center rounded-control border px-2 text-muted",
            day() === "" ? "border-border" : "border-accent text-fg"
          ]}
        >
          <span class="sr-only">{t().filter.olderThanDate}</span>
          <input
            type="date"
            id="filter-age-date"
            class="border-0 bg-transparent p-0 text-sm text-inherit outline-none"
            value={day()}
            onInput={(event) => {
              const value = event.currentTarget.value;
              setAge(value === "" ? ANY_AGE : { kind: "before", day: value });
            }}
          />
        </label>
      </div>
      <Show when={activeCount(props.filters) > 0}>
        <button
          type="button"
          id="filter-reset"
          class="ml-auto inline-flex h-8 items-center gap-1 rounded-control px-2 text-muted transition-colors duration-150 ease-out hover:bg-sel hover:text-fg"
          onClick={() => props.onChange({ types: new Set<T>(), age: ANY_AGE })}
        >
          <Icon name="x" size={12} />
          {t().filter.reset}
        </button>
      </Show>
    </div>
  );
}
