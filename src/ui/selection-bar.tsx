import type { JSX } from "@solidjs/web";
import { createSignal, For, onSettled, Show } from "solid-js";
import { TriCheckbox, type CheckState } from "./checkbox";
import { Icon, type IconName } from "./icons";

export interface KindOption {
  readonly id: string;
  readonly label: string;
  readonly icon: IconName;
  /** Tailwind text colour class for the icon, e.g. "text-hop". */
  readonly tone: string;
  readonly count: number;
  readonly state: CheckState;
}

type Phase = "idle" | "confirm" | "busy";
const CONFIRM_LOCK_MS = 500;
const CONFIRM_TIMEOUT_MS = 10_000;

/**
 * The one place to select and delete, shared by every list view. Left to right: select-all for
 * the view, the Select menu of kinds, the summary, Clear and Delete.
 *
 * Delete confirms in place: with confirmation on and two or more entries selected, the first
 * click turns Delete into Confirm (solid red, unclickable for half a second so a double click
 * can't confirm) and Clear into Cancel. Escape, Cancel or ten seconds go back.
 */
export function SelectionBar(props: {
  allLabel: string;
  allState: CheckState;
  onAll: () => void;
  kinds: readonly KindOption[];
  onKind: (id: string) => void;
  count: number;
  head: string;
  sub?: string | undefined;
  note?: string | undefined;
  askFirst: boolean;
  onClear: () => void;
  onDelete: () => Promise<void>;
}): JSX.Element {
  const [phase, setPhase] = createSignal<Phase>("idle");
  const [locked, setLocked] = createSignal(false);
  const [menuOpen, setMenuOpen] = createSignal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let menu: HTMLDivElement | undefined;

  const reset = (): void => {
    clearTimeout(timer);
    setLocked(false);
    setPhase("idle");
  };

  const run = async (): Promise<void> => {
    clearTimeout(timer);
    setPhase("busy");
    try {
      await props.onDelete();
    } finally {
      reset();
    }
  };

  const onDeleteClick = async (): Promise<void> => {
    if (phase() === "busy" || props.count === 0) return;
    if (phase() === "confirm") {
      if (!locked()) await run();
      return;
    }
    if (!props.askFirst || props.count < 2) {
      await run();
      return;
    }
    setPhase("confirm");
    setLocked(true);
    setTimeout(() => setLocked(false), CONFIRM_LOCK_MS);
    timer = setTimeout(reset, CONFIRM_TIMEOUT_MS);
  };

  const onKey = (event: KeyboardEvent): void => {
    if (event.key !== "Escape") return;
    if (menuOpen()) setMenuOpen(false);
    else if (phase() === "confirm") reset();
  };
  const onPointer = (event: PointerEvent): void => {
    if (menuOpen() && menu !== undefined && !menu.contains(event.target as Node)) {
      setMenuOpen(false);
    }
  };
  onSettled(() => {
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  });

  const button =
    "inline-flex h-9 items-center justify-center gap-1.5 rounded-control px-3 transition-colors duration-150 ease-out disabled:cursor-default disabled:opacity-50";

  return (
    <div
      id="selection-bar"
      class="sticky top-0 z-10 flex flex-wrap items-center gap-3.5 rounded-row border border-border bg-surface py-2.5 pr-2.5 pl-5 shadow-sm"
    >
      <TriCheckbox
        id="select-all"
        label={props.allLabel}
        state={props.allState}
        onChange={props.onAll}
      />
      <div class="relative" ref={(el) => (menu = el)}>
        <button
          type="button"
          id="select-menu"
          aria-haspopup="true"
          aria-expanded={menuOpen() ? "true" : "false"}
          class={`${button} h-8 border border-border px-2.5 text-sm text-fg hover:bg-sel`}
          onClick={() => setMenuOpen((open) => !open)}
        >
          Select
          <Icon name="down" size={12} class="text-faint" />
        </button>
        <Show when={menuOpen()}>
          <div
            role="group"
            aria-label="Select by kind"
            class="absolute top-10 left-0 z-20 w-72 rounded-control border border-border bg-raised p-1.5 shadow-raised"
          >
            <For each={props.kinds}>
              {(kind) => (
                <label class="flex h-9 items-center gap-2.5 rounded-chip px-2.5 hover:bg-sel">
                  <TriCheckbox
                    label={kind.label}
                    hideLabel
                    state={kind.state}
                    onChange={() => props.onKind(kind.id)}
                  />
                  <Icon name={kind.icon} size={15} class={kind.tone} />
                  <span class="flex-1">{kind.label}</span>
                  <span class="text-xs text-muted tabular-nums">{kind.count}</span>
                </label>
              )}
            </For>
          </div>
        </Show>
      </div>
      <span class="w-px self-stretch bg-border" />
      <div id="selection-summary" class="flex flex-col leading-tight">
        <span class="font-semibold">{props.head}</span>
        <Show when={props.sub}>
          <span class="text-xs text-muted">{props.sub}</span>
        </Show>
      </div>
      <Show when={props.note}>
        <span class="inline-flex items-center gap-1.5 text-xs text-muted">
          <Icon name="shield" size={14} class="text-keep" />
          {props.note}
        </span>
      </Show>
      <div class="flex-1" />
      <button
        type="button"
        id="clear-selection"
        class={`${button} min-w-21 border border-border text-fg hover:bg-sel`}
        disabled={phase() === "busy" || (phase() === "idle" && props.count === 0)}
        onClick={() => (phase() === "confirm" ? reset() : props.onClear())}
      >
        {phase() === "confirm" ? "Cancel" : "Clear"}
      </button>
      <button
        type="button"
        id={phase() === "confirm" ? "confirm-delete" : "delete"}
        class={[
          button,
          "min-w-26 border border-danger font-semibold",
          phase() === "confirm" ? "bg-danger text-danger-fg" : "text-danger hover:bg-sel",
          { "cursor-wait": locked() }
        ]}
        disabled={phase() === "busy" || props.count === 0 || locked()}
        onClick={() => void onDeleteClick()}
      >
        <Show
          when={phase() === "busy"}
          fallback={
            <>
              <Show when={phase() === "idle"}>
                <Icon name="trash" />
              </Show>
              {phase() === "confirm" ? "Confirm" : "Delete"}
            </>
          }
        >
          <span class="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
          Deleting
        </Show>
      </button>
    </div>
  );
}
