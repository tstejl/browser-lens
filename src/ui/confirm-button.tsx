import type { JSX } from "@solidjs/web";
import { createSignal, onSettled, Show } from "solid-js";
import { t } from "../i18n";
import { Icon, type IconName } from "./icons";
import { Sentences } from "./sentences";

const button =
  "inline-flex h-8 shrink-0 items-center justify-center gap-2 rounded-control px-3 text-sm transition duration-150 ease-out";

/**
 * A button that asks first, in the same popover as Delete in the selection bar: it opens under
 * the button, Escape, Cancel or a click outside closes it, and the confirming button has focus.
 */
export function ConfirmButton(props: {
  label: string;
  icon: IconName;
  /** Extra classes for the button, such as a selector for tests. */
  class: string;
  title: string;
  detail: string;
  onConfirm: () => void;
}): JSX.Element {
  const [open, setOpen] = createSignal(false);
  let root: HTMLDivElement | undefined;
  let opener: HTMLButtonElement | undefined;
  const close = (): void => {
    if (!open()) return;
    setOpen(false);
    opener?.focus({ preventScroll: true });
  };
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === "Escape") close();
  };
  const onPointer = (event: PointerEvent): void => {
    if (root !== undefined && !event.composedPath().includes(root)) close();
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
    <div class="relative" ref={(el) => (root = el)}>
      <button
        type="button"
        ref={(el) => (opener = el)}
        aria-haspopup="dialog"
        aria-expanded={open() ? "true" : "false"}
        class={[
          button,
          props.class,
          "border",
          open() ? "border-danger bg-sel text-danger" : "border-border hover:bg-sel"
        ]}
        onClick={() => (open() ? close() : setOpen(true))}
      >
        <Icon name={props.icon} size={16} class={open() ? "" : "text-muted"} />
        {props.label}
      </button>
      <Show when={open()}>
        <div
          role="dialog"
          aria-label={props.title}
          class="confirm-popover pop-in absolute top-10 right-0 z-30 w-70 rounded-row border border-border bg-raised p-4 shadow-raised"
        >
          <h2 class="text-base leading-snug font-semibold">{props.title}</h2>
          <Sentences class="mt-2 mb-4 text-sm text-muted" text={props.detail} />
          <div class="flex justify-end gap-2">
            <button
              type="button"
              class={`${button} min-w-24 border border-border text-fg hover:bg-sel`}
              onClick={close}
            >
              {t().common.cancel}
            </button>
            <button
              type="button"
              class={`${button} confirm min-w-24 border border-danger bg-danger font-semibold text-danger-fg active:scale-97`}
              ref={(el) => queueMicrotask(() => el.focus({ preventScroll: true }))}
              onClick={() => {
                setOpen(false);
                props.onConfirm();
              }}
            >
              <Icon name={props.icon} size={16} />
              {props.label}
            </button>
          </div>
        </div>
      </Show>
    </div>
  );
}
