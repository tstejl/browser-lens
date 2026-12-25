import type { JSX } from "@solidjs/web";
import { createSignal, For, onSettled, Show } from "solid-js";
import { t } from "../i18n";
import { TriCheckbox, type CheckState } from "./checkbox";
import { Icon, type IconName } from "./icons";

export interface KindOption {
  readonly id: string;
  readonly label: string;
  /** Null leaves the icon slot empty, so labels stay aligned. */
  readonly icon: IconName | null;
  /** Tailwind text color class for the icon, e.g. "text-hop". */
  readonly tone: string;
  readonly count: number;
  readonly state: CheckState;
}

const button =
  "inline-flex h-9 items-center justify-center gap-2 rounded-control px-3 transition duration-150 ease-out disabled:cursor-default";

/** A line in the delete confirmation, with its icon. */
export interface ConfirmFact {
  readonly icon: IconName;
  /** Tailwind text color class for the icon, e.g. "text-keep". */
  readonly tone: string;
  readonly text: string;
}

type Phase = "idle" | "confirm" | "busy";

/**
 * What is selected, as a small card that hangs under the bar's right end, below Clear and Delete
 * (above them with the bar at the bottom). It lives outside the bar's row so that selecting
 * never takes room from the hour chart or makes the row reflow. Pass it as the bar's `status`.
 */
export function SelectionSummary(props: {
  active: boolean;
  head: string;
  sub?: string | undefined;
}): JSX.Element {
  return (
    <Show when={props.active}>
      <div
        id="selection-summary"
        role="status"
        class="pop-in flex flex-wrap items-baseline justify-end gap-x-2 rounded-control border border-border bg-raised px-3 py-2 text-sm shadow-raised"
      >
        <span class="font-semibold">{props.head}</span>
        <Show when={props.sub}>
          <span class="text-muted">{props.sub}</span>
        </Show>
      </div>
    </Show>
  );
}

/**
 * The one place to delete a selection, shared by every list view: the summary, Clear and Delete.
 * It stays in place when nothing is selected: both buttons rest in a quiet, colorless state, so nothing appears or disappears as rows are selected.
 *
 * With confirmation on and two or more entries selected, Delete opens a small popover under
 * itself: a question, a few facts and Cancel / Delete. Its buttons sit below the one that was
 * clicked, so a double click can't confirm. Enter confirms; Escape, Cancel or a click outside
 * closes it.
 */
export function SelectionBar(props: {
  /** Entries Delete would remove. */
  count: number;
  /**
   * Whether anything is selected. Defaults to count > 0; a view can select groups whose pages
   * are all protected, which shows the summary with nothing to delete.
   */
  active?: boolean | undefined;
  askFirst: boolean;
  confirmTitle: string;
  confirmFacts: readonly ConfirmFact[];
  onClear: () => void;
  onDelete: () => Promise<void>;
}): JSX.Element {
  const [phase, setPhase] = createSignal<Phase>("idle");
  const active = (): boolean => props.active ?? props.count > 0;
  let root: HTMLDivElement | undefined;
  let opener: HTMLButtonElement | undefined;

  const close = (): void => {
    if (phase() !== "confirm") return;
    setPhase("idle");
    opener?.focus({ preventScroll: true });
  };

  const run = async (): Promise<void> => {
    setPhase("busy");
    try {
      await props.onDelete();
    } finally {
      setPhase("idle");
    }
  };

  const onDeleteClick = async (): Promise<void> => {
    if (phase() === "confirm") {
      close();
      return;
    }
    if (phase() === "busy" || props.count === 0) return;
    if (!props.askFirst || props.count < 2) {
      await run();
      return;
    }
    setPhase("confirm");
  };

  const onKey = (event: KeyboardEvent): void => {
    if (event.key === "Escape") close();
  };
  const onPointer = (event: PointerEvent): void => {
    if (root !== undefined && !root.contains(event.target as Node)) close();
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
    <div id="selection-bar" class="flex min-w-0 flex-1 basis-auto items-center gap-3">
      <button
        type="button"
        id="clear-selection"
        class={`${button} ml-auto border border-border text-fg enabled:hover:bg-sel disabled:text-faint`}
        disabled={phase() === "busy" || !active()}
        onClick={() => {
          setPhase("idle");
          props.onClear();
        }}
      >
        <Icon name="deselect" size={16} />
        {t().bar.clear}
      </button>
      <div class="relative" ref={(el) => (root = el)}>
        <button
          type="button"
          id="delete"
          ref={(el) => (opener = el)}
          aria-haspopup="dialog"
          aria-expanded={phase() === "confirm" ? "true" : "false"}
          class={[
            button,
            "min-w-28 border font-semibold enabled:active:scale-97",
            phase() === "confirm"
              ? "border-danger bg-sel text-danger"
              : "border-border text-faint enabled:border-danger enabled:text-danger enabled:hover:bg-sel"
          ]}
          disabled={phase() === "busy" || props.count === 0}
          onClick={() => void onDeleteClick()}
        >
          <Show
            when={phase() === "busy"}
            fallback={
              <>
                <Icon name="trash" size={16} />
                {t().bar.delete}
              </>
            }
          >
            <span class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            {t().bar.deleting}
          </Show>
        </button>
        <Show when={phase() === "confirm"}>
          <div
            id="delete-confirm"
            role="dialog"
            aria-labelledby="delete-confirm-title"
            class="bar-pop pop-in absolute top-11 right-0 z-30 w-70 rounded-row border border-border bg-raised p-4 shadow-raised"
          >
            <h2 id="delete-confirm-title" class="text-base leading-snug font-semibold">
              {props.confirmTitle}
            </h2>
            <ul class="mt-2 mb-4 flex flex-col gap-2 text-sm">
              <For each={props.confirmFacts}>
                {(fact) => (
                  <li class="flex items-center gap-2">
                    <Icon name={fact.icon} size={16} class={fact.tone} />
                    {fact.text}
                  </li>
                )}
              </For>
            </ul>
            <div class="flex justify-end gap-2">
              <button
                type="button"
                id="cancel-delete"
                class={`${button} min-w-20 border border-border text-fg hover:bg-sel`}
                onClick={close}
              >
                {t().common.cancel}
              </button>
              <button
                type="button"
                id="confirm-delete"
                ref={(el) => queueMicrotask(() => el.focus({ preventScroll: true }))}
                class={`${button} min-w-20 border border-danger bg-danger font-semibold text-danger-fg active:scale-97`}
                onClick={() => void run()}
              >
                {t().bar.delete}
              </button>
            </div>
          </div>
        </Show>
      </div>
    </div>
  );
}

/** Height the Select menu needs, in CSS pixels: four 36px rows, a divider and padding. */
const MENU_ROOM = 190;

/**
 * "Select" menu for one group of rows (a day): "All pages" first, then a checkbox per kind of
 * entry with its count. Kinds can be combined. A kind with no pages is shown but disabled.
 */
export function KindMenu(props: {
  all: { readonly count: number; readonly state: CheckState };
  onAll: () => void;
  kinds: readonly KindOption[];
  onKind: (id: string) => void;
  label: string;
}): JSX.Element {
  const [open, setOpen] = createSignal(false);
  const [upward, setUpward] = createSignal(false);
  let menu: HTMLDivElement | undefined;
  const toggle = (event: MouseEvent): void => {
    if (!open()) {
      // Open upwards when the menu would not fit below the button but fits above it.
      const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
      setUpward(window.innerHeight - box.bottom < MENU_ROOM && box.top > MENU_ROOM);
    }
    setOpen((value) => !value);
  };
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === "Escape") setOpen(false);
  };
  const onPointer = (event: PointerEvent): void => {
    if (open() && menu !== undefined && !menu.contains(event.target as Node)) setOpen(false);
  };
  onSettled(() => {
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  });
  const row = "flex h-9 items-center gap-2 rounded-chip px-2";
  return (
    <div class="kind-menu relative" ref={(el) => (menu = el)}>
      <button
        type="button"
        aria-label={props.label}
        aria-haspopup="true"
        aria-expanded={open() ? "true" : "false"}
        class={`${button} h-7 border border-border px-2 text-sm text-muted hover:bg-sel hover:text-fg`}
        onClick={toggle}
      >
        {t().common.select}
        <Icon name="down" size={12} class="text-faint" />
      </button>
      <Show when={open()}>
        <div
          role="group"
          aria-label={props.label}
          class={[
            "pop-in absolute left-0 z-20 w-72 rounded-control border border-border bg-raised p-2 shadow-raised",
            upward() ? "bottom-9" : "top-9"
          ]}
        >
          <label class={`kind-all ${row} hover:bg-sel`}>
            <TriCheckbox
              label={t().history.allPages}
              hideLabel
              state={props.all.state}
              onChange={props.onAll}
            />
            <Icon name="layers" size={16} class="text-faint" />
            <span class="flex-1 font-medium">{t().history.allPages}</span>
            <span class="text-xs text-muted tabular-nums">{props.all.count}</span>
          </label>
          <div class="mx-2 my-2 h-px bg-border" />
          <For each={props.kinds}>
            {(kind) => (
              <label class={[row, kind.count === 0 ? "kind-empty text-faint" : "hover:bg-sel"]}>
                <TriCheckbox
                  label={kind.label}
                  hideLabel
                  disabled={kind.count === 0}
                  state={kind.state}
                  onChange={() => props.onKind(kind.id)}
                />
                <Show when={kind.icon} fallback={<span class="w-4 shrink-0" aria-hidden="true" />}>
                  {(icon) => (
                    <Icon
                      name={icon()}
                      size={16}
                      class={kind.count === 0 ? "text-faint" : kind.tone}
                    />
                  )}
                </Show>
                <span class="flex-1">{kind.label}</span>
                <span class="text-xs tabular-nums">{kind.count}</span>
              </label>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}
