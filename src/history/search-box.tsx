import type { JSX } from "@solidjs/web";
import { durationMs } from "../ui/motion";
import {
  createEffect,
  createMemo,
  createSignal,
  For,
  Match,
  onSettled,
  Show,
  Switch,
  untrack
} from "solid-js";
import { Icon } from "../ui/icons";
import { replaceLastToken, searchHelp, type SiteCount } from "./search-help";

const menuRow =
  "flex w-full items-center gap-3 rounded-control px-2.5 py-2 text-left transition-colors duration-150 ease-out hover:bg-sel";

/** The ways to search, shown while the field is empty. */
const SYNTAX = [
  { syntax: "words", text: "Words in the title or address" },
  { syntax: "site:example.com", text: "One site and its subdomains" },
  { syntax: "re:pattern", text: "A regex on the address" }
] as const;

/**
 * The open or closed state of a view's search row. Opening focuses the field; "/" and Ctrl+K
 * (Cmd+K) open it from anywhere. Closing folds the row away first and clears the search once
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
  // An empty search closes when a click lands outside the bar; one with text stays.
  const onOutside = (event: PointerEvent): void => {
    if (!open() || props.value() !== "") return;
    const bar = document.querySelector("#sticky-bar");
    if (bar !== null && !event.composedPath().includes(bar)) close();
  };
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
    document.addEventListener("pointerdown", onOutside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onOutside);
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

const helper =
  "inline-flex h-7 shrink-0 items-center rounded-control border border-border px-2 font-mono text-xs text-muted transition-colors duration-150 ease-out hover:bg-sel hover:text-fg";

/**
 * The search row that grows out of the bar: a tall bordered field, buttons that insert the
 * site: and re: syntax, and Close. While the field is empty a menu under it lists the ways to
 * search; after "site:" it suggests sites from history.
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
  const [focused, setFocused] = createSignal(false);
  let input: HTMLInputElement | undefined;
  const help = createMemo(() => searchHelp(props.value, props.sites));
  /** The menu's rows that can be picked, as the search each one produces. */
  const options = createMemo((): string[] => {
    const current = help();
    if (current === null) return [];
    if (current.kind === "syntax") return ["", "site:", "re:"];
    if (current.kind === "sites")
      return current.sites.map((item) => replaceLastToken(props.value, `site:${item.host}`));
    return [];
  });
  const [active, setActive] = createSignal(-1);
  createEffect(
    () => props.value,
    () => {
      setActive(-1);
    }
  );
  const pick = (value: string): void => {
    props.onInput(value);
    input?.focus();
  };

  const insert = (syntax: string): void => {
    const value = props.value;
    pick(value === "" || value.endsWith(" ") ? `${value}${syntax}` : `${value} ${syntax}`);
  };

  return (
    <div id="search-row" class="flex items-center gap-2 py-2.5">
      <div class="relative min-w-0 flex-1">
        <input
          ref={(el) => (input = el)}
          id="search"
          type="search"
          aria-label={props.label}
          placeholder={props.placeholder}
          class="h-11 w-full rounded-control border border-border bg-bg px-3.5 text-base text-fg transition-colors duration-150 ease-out outline-none placeholder:text-faint focus:border-accent"
          value={props.value}
          onInput={(event) => props.onInput(event.currentTarget.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              props.onClose();
            } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              const count = options().length;
              if (count === 0) return;
              event.preventDefault();
              const step = event.key === "ArrowDown" ? 1 : -1;
              setActive((index) => (index + step + count) % count);
            } else if (event.key === "Enter" && active() >= 0) {
              event.preventDefault();
              pick(options()[active()] ?? props.value);
            }
          }}
        />
        <Show when={focused() && help() !== null}>
          {/* Same width as the field, so the two read as one piece. Pressing it keeps focus. */}
          <div
            id="search-help"
            class="bar-pop pop-in absolute top-full right-0 left-0 z-30 mt-1.5 rounded-row border border-border bg-raised p-1.5 shadow-raised"
            onPointerDown={(event) => event.preventDefault()}
          >
            <Switch>
              <Match when={help()?.kind === "syntax"}>
                <div class="px-2.5 pt-1 pb-1.5 text-xs text-faint">Search by</div>
                <For each={SYNTAX}>
                  {(row, index) => (
                    <button
                      type="button"
                      class={[menuRow, active() === index() ? "bg-sel" : ""]}
                      onClick={() => pick(options()[index()] ?? "")}
                    >
                      <span class="w-40 shrink-0 font-mono text-sm text-fg">{row.syntax}</span>
                      <span class="text-muted">{row.text}</span>
                    </button>
                  )}
                </For>
              </Match>
              <Match when={help()?.kind === "sites"}>
                <div class="px-2.5 pt-1 pb-1.5 text-xs text-faint">Sites in your history</div>
                <For
                  each={(() => {
                    const current = help();
                    return current?.kind === "sites" ? current.sites : [];
                  })()}
                >
                  {(item, index) => (
                    <button
                      type="button"
                      class={[menuRow, "site-option", active() === index() ? "bg-sel" : ""]}
                      onClick={() => pick(options()[index()] ?? props.value)}
                    >
                      <Icon name="globe" size={15} class="shrink-0 text-faint" />
                      <span class="min-w-0 flex-1 font-mono text-sm break-all text-fg">
                        {item.host}
                      </span>
                      <span class="shrink-0 text-xs text-muted tabular-nums">
                        {item.pages === 1 ? "1 page" : `${String(item.pages)} pages`}
                      </span>
                    </button>
                  )}
                </For>
              </Match>
              <Match when={help()?.kind === "regex"}>
                {(() => {
                  const current = help();
                  const error = current?.kind === "regex" ? current.error : null;
                  return (
                    <p
                      class={[
                        "flex items-center gap-2 px-2.5 py-1.5 text-sm",
                        error === null ? "text-muted" : "text-danger"
                      ]}
                    >
                      <Icon name="info" size={15} class="shrink-0" />
                      {error ?? (
                        <span>
                          JavaScript regex, evaluated as <code class="font-mono">/pattern/i</code>
                        </span>
                      )}
                    </p>
                  );
                })()}
              </Match>
            </Switch>
          </div>
        </Show>
      </div>
      <button
        type="button"
        class={helper}
        title="Search one site and its subdomains"
        onClick={() => insert("site:")}
      >
        site:
      </button>
      <button
        type="button"
        class={helper}
        title="Search addresses with a regex"
        onClick={() => insert("re:")}
      >
        re:
      </button>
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
  );
}
