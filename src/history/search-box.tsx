import type { JSX } from "@solidjs/web";
import { durationMs } from "../ui/motion";
import { createEffect, createSignal, onSettled, untrack } from "solid-js";
import { t } from "../i18n";
import { Icon } from "../ui/icons";

/**
 * The open or closed state of a view's search row. Opening focuses the field; "/" and Ctrl+K
 * (Cmd+K) open it from anywhere. Like the filter row it stays open until Search, Close or
 * Escape closes it; a click elsewhere leaves it alone. Closing folds the row away first and clears the search once
 * it is shut: clearing re-renders the list, which would take the frames the animation needs.
 */
export function createSearch(props: { value: () => string; onInput: (value: string) => void }): {
  open: () => boolean;
  toggle: () => void;
  show: () => void;
  close: () => void;
} {
  const [open, setOpen] = createSignal(untrack(() => props.value() !== ""));
  const show = (): void => {
    setOpen(true);
    // The row mounts closed; focus once it is in the page.
    requestAnimationFrame(() =>
      document.querySelector<HTMLInputElement>("#search")?.focus({ preventScroll: true })
    );
  };
  const close = (): void => {
    if (!open()) return;
    setOpen(false);
    setTimeout(() => {
      if (!open()) props.onInput("");
    }, durationMs("base"));
  };
  // A search set from elsewhere (Same site, a link with ?q=) opens the row; one emptied from
  // elsewhere (Back) closes it.
  createEffect(
    () => props.value() !== "",
    (has) => {
      if (has) setOpen(true);
      else if (open() && document.activeElement?.id !== "search") setOpen(false);
    },
    { defer: true }
  );
  const onKey = (event: KeyboardEvent): void => {
    const target = event.target;
    const typing =
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLElement && target.isContentEditable);
    const slash = event.key === "/" && !typing && !event.metaKey && !event.ctrlKey;
    const commandK = event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey);
    if (slash || commandK) {
      event.preventDefault();
      show();
    }
  };
  onSettled(() => {
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
    };
  });
  return { open, show, close, toggle: () => (open() ? close() : show()) };
}

/**
 * The Search button in the bar, the twin of Filter: icon and label, an accent border while the
 * search row is open. Pressed again it closes the row and clears the search.
 */
export function SearchButton(props: { open: boolean; onToggle: () => void }): JSX.Element {
  return (
    <button
      type="button"
      id="search-open"
      aria-expanded={props.open ? "true" : "false"}
      aria-controls="search-row"
      title={props.open ? t().search.closeHint : t().search.openHint}
      class={[
        "inline-flex h-9 shrink-0 items-center gap-2 rounded-control border px-3 text-fg transition-colors duration-150 ease-out hover:bg-sel active:scale-97",
        props.open ? "border-accent bg-sel" : "border-border bg-surface"
      ]}
      onClick={() => props.onToggle()}
    >
      <Icon name="search" size={16} />
      {t().search.open}
    </button>
  );
}

/**
 * The search row that grows out of the bar: a tall field whose placeholder names the ways to
 * search, and Close beside it.
 */
export function SearchRow(props: {
  value: string;
  onInput: (value: string) => void;
  onClose: () => void;
  label: string;
}): JSX.Element {
  return (
    <div id="search-row" class="flex items-center gap-2 py-2">
      <input
        id="search"
        type="search"
        aria-label={props.label}
        placeholder={t().search.placeholder}
        class="h-11 min-w-0 flex-1 rounded-control border border-border bg-bg px-4 text-base text-fg outline-none placeholder:text-faint"
        value={props.value}
        onInput={(event) => props.onInput(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            props.onClose();
          }
        }}
      />
      <button
        type="button"
        id="search-close"
        class="inline-flex h-9 shrink-0 items-center gap-2 rounded-control px-2 text-muted transition-colors duration-150 ease-out hover:bg-sel hover:text-fg"
        onClick={() => props.onClose()}
      >
        <Icon name="x" size={16} />
        {t().common.close}
      </button>
    </div>
  );
}
