import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, onSettled, Show, untrack } from "solid-js";
import { Icon } from "./icons";

const iconButton =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-control border border-border bg-surface text-faint transition-colors duration-150 ease-out hover:bg-sel hover:text-fg";

/**
 * Search in the sticky bar: an icon until it is needed, then a field that opens over the bar's
 * navigation. "/" opens it from anywhere; Escape or the x clears and closes it. A single
 * `site:` filter shows as a chip with its own x, so getting back to everything is one click.
 */
export function SearchBox(props: {
  value: string;
  onInput: (value: string) => void;
  /** Reports whether the field is open, so the bar can hide what it covers. */
  onOpen: (open: boolean) => void;
  placeholder: string;
  label: string;
}): JSX.Element {
  const [open, setOpen] = createSignal(untrack(() => props.value !== ""));
  const [focused, setFocused] = createSignal(false);
  let input: HTMLInputElement | undefined;

  createEffect(
    () => open() || props.value !== "",
    (isOpen) => {
      props.onOpen(isOpen);
    }
  );

  const show = (): void => {
    setOpen(true);
    requestAnimationFrame(() => input?.focus());
  };
  const close = (): void => {
    props.onInput("");
    setOpen(false);
  };
  const site = (): string | null => /^site:(\S+)$/u.exec(props.value.trim())?.[1] ?? null;

  const onKey = (event: KeyboardEvent): void => {
    const target = event.target;
    const typing =
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLElement && target.isContentEditable);
    if (event.key === "/" && !typing && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      show();
    }
  };
  onSettled(() => {
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  return (
    <Show
      when={open() || props.value !== ""}
      fallback={
        <button
          type="button"
          id="search-open"
          class={iconButton}
          aria-label={`${props.label} (/)`}
          title={`${props.label} (/)`}
          onClick={show}
        >
          <Icon name="search" />
        </button>
      }
    >
      <label class="search-box grow-in flex h-9 min-w-0 flex-1 basis-72 items-center gap-2 rounded-control border border-accent bg-bg px-3 text-faint">
        <Icon name="search" />
        <Show when={site() !== null && !focused()}>
          <span class="site-chip inline-flex shrink-0 items-center gap-1 rounded-chip bg-line py-0.5 pr-1 pl-2 text-sm text-fg">
            site:{site()}
            <button
              type="button"
              aria-label="Remove the site filter"
              class="inline-flex rounded-chip p-0.5 text-faint hover:bg-sel hover:text-fg"
              onClick={(event) => {
                event.preventDefault();
                props.onInput("");
                input?.focus();
              }}
            >
              <Icon name="x" size={13} />
            </button>
          </span>
        </Show>
        <input
          ref={(el) => (input = el)}
          id="search"
          type="search"
          aria-label={props.label}
          placeholder={props.placeholder}
          class={[
            "min-w-0 flex-1 bg-transparent text-fg outline-none placeholder:text-faint",
            site() !== null && !focused() ? "w-0 opacity-0" : ""
          ]}
          value={props.value}
          onInput={(event) => props.onInput(event.currentTarget.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              close();
            }
          }}
        />
        <button
          type="button"
          id="search-close"
          aria-label="Clear and close search"
          class="inline-flex shrink-0 rounded-chip p-0.5 text-faint hover:bg-sel hover:text-fg"
          onClick={(event) => {
            event.preventDefault();
            close();
          }}
        >
          <Icon name="x" size={15} />
        </button>
      </label>
    </Show>
  );
}
