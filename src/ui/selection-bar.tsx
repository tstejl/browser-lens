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

const button =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-control px-3 transition-colors duration-150 ease-out disabled:cursor-default";

type Phase = "idle" | "confirm" | "busy";
const CONFIRM_LOCK_MS = 500;
const CONFIRM_TIMEOUT_MS = 10_000;

/**
 * The one place to delete a selection, shared by every list view: the summary, Clear and Delete.
 * It stays in place when nothing is selected: the summary is empty and both buttons rest in a
 * quiet, colourless state, so nothing appears or disappears as rows are ticked.
 *
 * Delete confirms in place: with confirmation on and two or more entries selected, the first
 * click fills Delete in red as Confirm (same size and place; clicks in its first half second are
 * ignored, so a double click can't confirm) and turns Clear into Cancel. Escape, Cancel or ten seconds go back.
 */
export function SelectionBar(props: {
  count: number;
  head: string;
  sub?: string | undefined;
  askFirst: boolean;
  onClear: () => void;
  onDelete: () => Promise<void>;
}): JSX.Element {
  const [phase, setPhase] = createSignal<Phase>("idle");
  const [locked, setLocked] = createSignal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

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
    if (event.key === "Escape" && phase() === "confirm") reset();
  };
  onSettled(() => {
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", onKey);
    };
  });

  return (
    <div id="selection-bar" class="flex min-w-0 flex-1 items-center gap-3">
      <Show when={props.count > 0}>
        <div id="selection-summary" class="flex min-w-0 flex-col leading-tight">
          <span class="font-semibold whitespace-nowrap">{props.head}</span>
          <Show when={props.sub}>
            <span class="text-xs text-muted">{props.sub}</span>
          </Show>
        </div>
      </Show>
      <div class="flex-1" />
      <button
        type="button"
        id="clear-selection"
        class={`${button} w-21 border border-border text-fg enabled:hover:bg-sel disabled:text-faint`}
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
          "w-28 border font-semibold duration-200",
          phase() === "confirm"
            ? "border-danger bg-danger text-danger-fg"
            : "border-border text-faint enabled:border-danger enabled:text-danger enabled:hover:bg-sel"
        ]}
        aria-disabled={locked() ? "true" : undefined}
        disabled={phase() === "busy" || (phase() === "idle" && props.count === 0)}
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

/** "Select" menu: a checkbox per kind of entry, with its count. Kinds can be combined. */
export function KindMenu(props: {
  kinds: readonly KindOption[];
  onKind: (id: string) => void;
  label: string;
}): JSX.Element {
  const [open, setOpen] = createSignal(false);
  let menu: HTMLDivElement | undefined;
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
  return (
    <div class="kind-menu relative" ref={(el) => (menu = el)}>
      <button
        type="button"
        aria-label={props.label}
        aria-haspopup="true"
        aria-expanded={open() ? "true" : "false"}
        class={`${button} h-8 border border-border px-2.5 text-sm text-fg hover:bg-sel`}
        onClick={() => setOpen((value) => !value)}
      >
        Select
        <Icon name="down" size={12} class="text-faint" />
      </button>
      <Show when={open()}>
        <div
          role="group"
          aria-label="Select by kind"
          class="absolute top-10 right-0 z-20 w-72 rounded-control border border-border bg-raised p-1.5 shadow-raised"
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
  );
}
