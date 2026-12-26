import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, onSettled, untrack } from "solid-js";
import { t } from "../i18n";
import { placeBarPop } from "../ui/bar-pop";
import { Icon } from "../ui/icons";
import { dayKey, keyToDate, monthGrid } from "./days";
import { fmt } from "./format";

const navButton =
  "inline-flex size-8 items-center justify-center rounded-control border border-border text-faint transition-colors duration-150 ease-out enabled:hover:bg-sel disabled:opacity-40";

/**
 * A month of days under the date in the History bar. Days with history can be picked; the rest
 * are dimmed. Escape, a click outside or picking a day closes it.
 */
export function Calendar(props: {
  /** The day shown in the feed, as a day key. */
  value: string;
  days: ReadonlySet<string>;
  onPick: (key: string) => void;
  onClose: () => void;
}): JSX.Element {
  const start = untrack(() => keyToDate(props.value));
  const [month, setMonth] = createSignal({ year: start.getFullYear(), month: start.getMonth() });
  const today = dayKey(Date.now());
  const cells = createMemo(() => monthGrid(month().year, month().month, fmt().weekStart));
  const heads = createMemo(() =>
    Array.from({ length: 7 }, (_, index) =>
      // 4 January 2026 is a Sunday.
      fmt().weekday(new Date(2026, 0, 4 + fmt().weekStart + index))
    )
  );
  const step = (by: number): void => {
    const next = new Date(month().year, month().month + by, 1);
    setMonth({ year: next.getFullYear(), month: next.getMonth() });
  };
  const atToday = (): boolean => {
    const now = new Date();
    return month().year === now.getFullYear() && month().month === now.getMonth();
  };

  let root: HTMLDivElement | undefined;
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === "Escape") props.onClose();
  };
  const onPointer = (event: PointerEvent): void => {
    const path = event.composedPath();
    // The date button toggles the calendar itself, so a press on it is not "outside".
    const onToggle = path.some(
      (target) => target instanceof HTMLElement && target.id === "pick-day"
    );
    if (root !== undefined && !path.includes(root) && !onToggle) props.onClose();
  };
  onSettled(() => {
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  });

  return (
    <div
      ref={(el) => {
        root = el;
        placeBarPop(el);
      }}
      id="calendar"
      role="dialog"
      aria-label={t().history.goToDay}
      class="bar-pop pop-in absolute right-0 left-0 z-20 rounded-panel border border-border bg-raised p-3 shadow-raised"
    >
      <div class="mb-2 flex items-center justify-between">
        <button
          type="button"
          class={navButton}
          aria-label={t().history.previousMonth}
          onClick={() => step(-1)}
        >
          <Icon name="left" size={16} />
        </button>
        <span id="calendar-month" class="font-semibold">
          {fmt().month(new Date(month().year, month().month, 1))}
        </span>
        <button
          type="button"
          class={navButton}
          aria-label={t().history.nextMonth}
          disabled={atToday()}
          onClick={() => step(1)}
        >
          <Icon name="right" size={16} />
        </button>
      </div>
      <div class="grid grid-cols-7 gap-1 text-center">
        <For each={heads()}>{(head) => <span class="py-1 text-xs text-faint">{head}</span>}</For>
        <For each={cells()}>
          {(cell) => {
            if (cell === null) return <span />;
            const key = dayKey(cell.getTime());
            const has = (): boolean => props.days.has(key);
            return (
              <button
                type="button"
                class={[
                  "calendar-day flex h-9 flex-col items-center justify-center rounded-control tabular-nums transition-colors duration-150 ease-out",
                  has()
                    ? "font-medium text-fg hover:bg-sel"
                    : "cursor-default text-faint opacity-50",
                  key === props.value ? "bg-sel" : "",
                  key === today ? "ring-1 ring-fg" : ""
                ]}
                disabled={!has()}
                aria-label={fmt().day(cell)}
                aria-current={key === props.value ? "date" : undefined}
                data-day={key}
                onClick={() => props.onPick(key)}
              >
                {cell.getDate()}
              </button>
            );
          }}
        </For>
      </div>
      <div class="mt-2 flex">
        <button
          type="button"
          class="inline-flex h-8 items-center rounded-control border border-border px-3 text-sm hover:bg-sel"
          onClick={() => props.onPick(today)}
        >
          {t().history.today}
        </button>
      </div>
    </div>
  );
}
