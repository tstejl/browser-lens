import type { JSX } from "@solidjs/web";
import { createSignal, For, onSettled, Show } from "solid-js";
import { t } from "../i18n";
import { placeBarPop } from "./bar-pop";
import { Icon, type IconName } from "./icons";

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
            ref={placeBarPop}
            role="dialog"
            aria-labelledby="delete-confirm-title"
            class="bar-pop pop-in absolute right-0 z-30 w-70 rounded-row border border-border bg-raised p-4 shadow-raised"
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
