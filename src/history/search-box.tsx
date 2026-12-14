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
  { syntax: "re:pattern", text: "A regular expression on the address" }
] as const;

const iconButton =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-control border border-border bg-surface text-faint transition-colors duration-150 ease-out hover:bg-sel hover:text-fg";

/**
 * Search in the sticky bar: an icon until it is needed, then a field that opens over the bar's
 * navigation. "/" opens it from anywhere; Escape or the x clears and closes it. The query
 * stays plain text, so there is one way to clear it.
 */
export function SearchBox(props: {
  value: string;
  onInput: (value: string) => void;
  /** Reports whether the field is open, so the bar can hide what it covers. */
  onOpen: (open: boolean) => void;
  placeholder: string;
  label: string;
  /** Sites in history, suggested after "site:". */
  sites: readonly SiteCount[];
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

  // Opened from the keyboard, the field appears at once: shortcuts should feel instant.
  const [instant, setInstant] = createSignal(false);
  const show = (fromKeyboard = false): void => {
    setInstant(fromKeyboard);
    setOpen(true);
    requestAnimationFrame(() => input?.focus());
  };
  // Closing plays the opening animation backwards, then removes the field. The search is
  // cleared only after that: clearing it re-renders the whole list, which would otherwise
  // take the frames the animation needs.
  const [closing, setClosing] = createSignal(false);
  const close = (): void => {
    if (closing()) return;
    setInstant(false);
    setClosing(true);
    setTimeout(() => {
      props.onInput("");
      setClosing(false);
      setOpen(false);
    }, durationMs("base"));
  };
  let container: HTMLDivElement | undefined;
  // An empty field closes when a click lands outside it; one with a search stays.
  const onOutside = (event: PointerEvent): void => {
    if (!open() || props.value !== "" || container === undefined) return;
    if (!event.composedPath().includes(container)) close();
  };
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

  const onKey = (event: KeyboardEvent): void => {
    const target = event.target;
    const typing =
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLElement && target.isContentEditable);
    if (event.key === "/" && !typing && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      show(true);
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
          onClick={() => show()}
        >
          <Icon name="search" />
        </button>
      }
    >
      <div ref={(el) => (container = el)} class="relative flex min-w-0 flex-1 basis-72">
        <label
          class={[
            "search-box flex h-9 min-w-0 flex-1 items-center gap-2 rounded-control border border-accent bg-bg px-3 text-faint",
            closing() ? "shrink-out" : instant() ? "" : "grow-in"
          ]}
        >
          <Icon name="search" />
          <input
            ref={(el) => (input = el)}
            id="search"
            type="search"
            aria-label={props.label}
            placeholder={props.placeholder}
            class="min-w-0 flex-1 bg-transparent text-fg outline-none placeholder:text-faint"
            value={props.value}
            onInput={(event) => props.onInput(event.currentTarget.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                close();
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
        <Show when={focused() && help() !== null}>
          {/* Same width as the field, so the two read as one piece. Pressing it keeps focus. */}
          <div
            id="search-help"
            class="pop-in absolute top-full right-0 left-0 z-30 mt-1.5 rounded-row border border-border bg-raised p-1.5 shadow-raised"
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
                          JavaScript regular expression, evaluated as{" "}
                          <code class="font-mono">/pattern/i</code>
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
    </Show>
  );
}
