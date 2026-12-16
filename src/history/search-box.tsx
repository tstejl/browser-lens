import type { JSX } from "@solidjs/web";
import { durationMs } from "../ui/motion";
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  Match,
  onSettled,
  Switch,
  untrack
} from "solid-js";
import { Icon } from "../ui/icons";
import { replaceLastToken, searchHelp, type SiteCount } from "./search-help";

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
      title={props.open ? "Close search and clear it" : "Search (/ or Ctrl+K)"}
      class={[
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-control border px-3 text-fg transition-colors duration-150 ease-out hover:bg-sel active:scale-97",
        props.open ? "border-accent bg-sel" : "border-border bg-surface"
      ]}
      onClick={() => props.onToggle()}
    >
      <Icon name="search" size={15} />
      Search
    </button>
  );
}

const chip =
  "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-control border border-border px-2 transition-colors duration-150 ease-out hover:bg-sel hover:text-fg";

/**
 * The search row that grows out of the bar: a tall field with Close beside it, and a line under
 * it that says how to search. That line changes with what is typed: the ways to search (each
 * one inserts its syntax), sites from history after "site:", the regex flavor or its error
 * after "re:". It sits inside the row rather than in a menu, so it never covers the filter row.
 */
export function SearchRow(props: {
  value: string;
  onInput: (value: string) => void;
  onClose: () => void;
  placeholder: string;
  label: string;
  /** Sites in history, suggested after "site:". Leave empty to suggest none. */
  sites: readonly SiteCount[];
}): JSX.Element {
  let input: HTMLInputElement | undefined;
  const help = createMemo(() => searchHelp(props.value, props.sites));
  const pick = (value: string): void => {
    props.onInput(value);
    input?.focus();
  };
  const insert = (syntax: string): void => {
    const value = props.value;
    pick(value === "" || value.endsWith(" ") ? `${value}${syntax}` : `${value} ${syntax}`);
  };
  const sites = (): readonly SiteCount[] => {
    const current = help();
    return current?.kind === "sites" ? current.sites : [];
  };
  const regexError = (): string | null => {
    const current = help();
    return current?.kind === "regex" ? current.error : null;
  };

  return (
    <div id="search-row" class="flex flex-col gap-2 pt-2.5 pb-2">
      <div class="flex items-center gap-2">
        <input
          ref={(el) => (input = el)}
          id="search"
          type="search"
          aria-label={props.label}
          aria-describedby="search-help"
          placeholder={props.placeholder}
          class="h-11 min-w-0 flex-1 rounded-control border border-border bg-bg px-3.5 text-base text-fg outline-none placeholder:text-faint"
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
          class="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-control px-2.5 text-muted transition-colors duration-150 ease-out hover:bg-sel hover:text-fg"
          onClick={() => props.onClose()}
        >
          <Icon name="x" size={15} />
          Close
        </button>
      </div>
      {/* One line high whatever it shows: suggestions that don't fit wrap out of sight rather
          than push the list down. */}
      <div
        id="search-help"
        class="flex h-7 flex-wrap items-center gap-x-3 gap-y-4 overflow-hidden text-sm text-muted"
      >
        <Switch>
          <Match when={help()?.kind === "sites"}>
            <span class="shrink-0 text-faint">Sites</span>
            <For each={sites()}>
              {(item) => (
                <button
                  type="button"
                  class={`${chip} site-option`}
                  onClick={() => pick(replaceLastToken(props.value, `site:${item.host}`))}
                >
                  <span class="font-mono text-fg">{item.host}</span>
                  <span class="text-xs text-faint tabular-nums">{item.pages}</span>
                </button>
              )}
            </For>
          </Match>
          <Match when={help()?.kind === "regex"}>
            <span
              class={["inline-flex items-center gap-2", regexError() === null ? "" : "text-danger"]}
            >
              <Icon name="info" size={15} class="shrink-0" />
              {regexError() ?? (
                <span>
                  A JavaScript regex on the address, matched as{" "}
                  <code class="font-mono">/pattern/i</code>
                </span>
              )}
            </span>
          </Match>
          <Match when={true}>
            <span class="shrink-0">Words match the title or address</span>
            <span class="inline-flex shrink-0 items-center gap-2">
              <button
                type="button"
                class={`${chip} font-mono text-fg`}
                title="Insert site:"
                onClick={() => insert("site:")}
              >
                site:
              </button>
              One site and its subdomains
            </span>
            <span class="inline-flex shrink-0 items-center gap-2">
              <button
                type="button"
                class={`${chip} font-mono text-fg`}
                title="Insert re:"
                onClick={() => insert("re:")}
              >
                re:
              </button>
              A regex on the address
            </span>
          </Match>
        </Switch>
      </div>
    </div>
  );
}
