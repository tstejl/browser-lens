import { EmptyState } from "../ui/empty-state";
import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, For, onSettled, Show, untrack } from "solid-js";
import {
  addLine,
  isKept,
  keepListLines,
  parseKeepList,
  removeLine,
  replaceLine,
  ruleLine,
  wwwVariant,
  type RuleType
} from "../keep-list";
import { ConfirmButton } from "../ui/confirm-button";
import { Expand } from "../ui/expand";
import { foldAway, rowsFor } from "../ui/fold-away";
import { Icon } from "../ui/icons";
import type { HistoryEntry } from "./query";
import { UrlText } from "./url-text";
import { shortUrl } from "./short-url";

const TYPES: readonly {
  type: RuleType;
  label: string;
  placeholder: string;
  explains: string;
  /** An example rule, one address it keeps and one it does not. */
  rule: string;
  keeps: string;
  skips: string;
}[] = [
  {
    type: "site",
    label: "Site",
    placeholder: "example.com",
    explains: "Every page of the site and its subdomains.",
    rule: "example.com",
    keeps: "docs.example.com/a",
    skips: "example.org"
  },
  {
    type: "starts-with",
    label: "Starts with",
    placeholder: "example.com/docs/",
    explains: "Addresses that begin with this.",
    rule: "https://example.com/docs",
    keeps: "https://example.com/docs/intro?ref=x",
    skips: "https://example.com/blog"
  },
  {
    type: "exact",
    label: "Exact",
    placeholder: "example.com/page?id=1",
    explains: "Only this address, character for character.",
    rule: "https://example.com/a?id=1",
    keeps: "https://example.com/a?id=1",
    skips: "https://example.com/a?id=1&ref=x"
  },
  {
    type: "pattern",
    label: "Regex",
    placeholder: "token=\\w+",
    explains: "Addresses matching a JavaScript regex.",
    rule: "token=",
    keeps: "example.com/?token=abc",
    skips: "example.com/?tok=abc"
  }
];

/** Schemes offered in front of Starts with and Exact rules, which need a full address. */
const SCHEMES = ["https://", "http://", "ftp://", "file://"] as const;

/** The scheme an address starts with, such as "https://", or null. */
function schemeOf(value: string): string | null {
  return /^[a-z][\w+.-]*:\/\//i.exec(value.trim())?.[0].toLowerCase() ?? null;
}

const LABEL: Record<RuleType, string> = {
  site: "Site",
  "starts-with": "Starts with",
  exact: "Exact",
  pattern: "Regex"
};

function plural(count: number, one: string, many = `${one}s`): string {
  return `${String(count)} ${count === 1 ? one : many}`;
}

const button =
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-control px-3 transition duration-150 ease-out";
const quiet = `${button} h-8 border border-border text-sm hover:bg-sel`;

function keeps(entries: readonly HistoryEntry[], line: string): HistoryEntry[] {
  const rules = parseKeepList(line).rules;
  return entries.filter((entry) => isKept(entry.url, rules));
}

/**
 * The form that adds a rule or changes one: the four rule types as cards, the value, and a
 * live preview of the history pages it would keep.
 */
function RuleEditor(props: {
  type: RuleType;
  value: string;
  entries: readonly HistoryEntry[];
  /** "add" for a new rule, "edit" to change an existing one. */
  mode: "add" | "edit";
  onSubmit: (line: string) => Promise<void>;
  onCancel: () => void;
}): JSX.Element {
  // Seeded once; the props only give the starting point.
  const [type, setType] = createSignal<RuleType>(untrack(() => props.type));
  // Starts with and Exact take a full address: the scheme sits in a menu in front of the field,
  // https:// unless the address being edited has another one.
  const start = untrack(() => props.value);
  const startScheme = schemeOf(start);
  const [scheme, setScheme] = createSignal<string>(
    startScheme !== null && (SCHEMES as readonly string[]).includes(startScheme)
      ? startScheme
      : "https://"
  );
  const [draft, setDraft] = createSignal(
    startScheme !== null && (SCHEMES as readonly string[]).includes(startScheme)
      ? start.trim().slice(startScheme.length)
      : start
  );
  const needsScheme = (): boolean => type() === "starts-with" || type() === "exact";
  /** What the rule is made of: the field, with the chosen scheme when the type needs one. */
  const full = (): string =>
    needsScheme() && draft().trim() !== "" && schemeOf(draft()) === null
      ? `${scheme()}${draft().trim()}`
      : draft();
  const candidate = createMemo(() => ruleLine(type(), full()));
  /** Typing or pasting a full address moves a known scheme into the menu. */
  const onDraft = (value: string): void => {
    const typed = schemeOf(value);
    if (needsScheme() && typed !== null && (SCHEMES as readonly string[]).includes(typed)) {
      setScheme(typed);
      setDraft(value.trim().slice(typed.length));
      return;
    }
    setDraft(value);
  };
  const current = (): (typeof TYPES)[number] | undefined =>
    TYPES.find((item) => item.type === type());
  const preview = createMemo(() => {
    const result = candidate();
    return result.ok ? keeps(props.entries, result.line) : [];
  });
  /** When an address rule matches nothing, the www or non-www address that would match. */
  const nearMiss = createMemo(() => {
    if (type() !== "exact" && type() !== "starts-with") return null;
    if (!candidate().ok || preview().length > 0) return null;
    const variant = wwwVariant(full());
    if (variant === null) return null;
    const result = ruleLine(type(), variant);
    if (!result.ok) return null;
    const count = keeps(props.entries, result.line).length;
    return count === 0 ? null : { variant, count };
  });

  /** After an add, what was added and how many pages it keeps; the panel stays open. */
  const [added, setAdded] = createSignal<{ value: string; pages: number } | null>(null);
  let field: HTMLInputElement | undefined;
  // autofocus does not apply to fields added after the page loaded.
  onSettled(() => field?.focus({ preventScroll: true }));
  const submit = async (event: SubmitEvent): Promise<void> => {
    event.preventDefault();
    const result = candidate();
    if (!result.ok) return;
    const pages = preview().length;
    await props.onSubmit(result.line);
    if (props.mode === "add") {
      setAdded({ value: full().trim(), pages });
      setDraft("");
      field?.focus();
    }
  };

  return (
    <form
      class="rule-editor m-1 flex flex-col gap-3 rounded-row border border-border bg-raised p-4"
      onSubmit={(event) => void submit(event)}
      onKeyDown={(event) => {
        if (event.key === "Escape") props.onCancel();
      }}
    >
      {/* One row of the four types, then one panel for the chosen type: what it keeps, the rule
          as you would type it, and an address it keeps beside one it skips. */}
      <div
        role="radiogroup"
        aria-label="Rule type"
        class="grid grid-cols-4 gap-1 rounded-control border border-border bg-bg p-1"
      >
        <For each={TYPES}>
          {(item) => (
            <button
              type="button"
              role="radio"
              id={`rule-${item.type}`}
              aria-checked={type() === item.type ? "true" : "false"}
              class={[
                "h-9 rounded-chip px-2 font-medium transition-colors duration-150 ease-out",
                type() === item.type ? "bg-fg text-bg" : "text-muted hover:bg-sel hover:text-fg"
              ]}
              onClick={() => setType(item.type)}
            >
              {item.label}
            </button>
          )}
        </For>
      </div>
      <Show when={current()}>
        {(item) => (
          <div id="rule-example" class="flex flex-col gap-2.5 rounded-control bg-line px-3.5 py-3">
            <p class="text-muted">{item().explains}</p>
            <div class="flex flex-col gap-1.5 font-mono text-sm">
              <span class="flex items-start gap-3 border-b border-border pb-2 text-fg">
                <span class="w-18 shrink-0 font-sans text-faint">Rule</span>
                <UrlText text={item().rule} />
              </span>
              <span class="flex items-start gap-3 text-fg">
                <span class="inline-flex w-18 shrink-0 items-center gap-1.5 font-sans text-keep">
                  <Icon name="check" size={14} class="shrink-0" />
                  Keeps
                </span>
                <UrlText text={item().keeps} />
              </span>
              <span class="flex items-start gap-3 text-muted">
                <span class="inline-flex w-18 shrink-0 items-center gap-1.5 font-sans text-faint">
                  <Icon name="x" size={14} class="shrink-0" />
                  Skips
                </span>
                <UrlText text={item().skips} />
              </span>
            </div>
          </div>
        )}
      </Show>
      <div class="flex min-w-0 rounded-control border border-border bg-bg focus-within:border-accent">
        <Show when={needsScheme()}>
          <div class="relative flex shrink-0 border-r border-border">
            <select
              id="rule-scheme"
              aria-label="Scheme"
              class="h-10 appearance-none rounded-l-control border-0 bg-line pr-9 pl-3.5 font-mono text-sm text-fg outline-none hover:bg-sel"
              value={scheme()}
              onChange={(event) => setScheme(event.currentTarget.value)}
            >
              <For each={SCHEMES}>{(item) => <option value={item}>{item}</option>}</For>
            </select>
            <Icon
              name="down"
              size={14}
              class="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted"
            />
          </div>
        </Show>
        <input
          ref={(el) => (field = el)}
          id="rule-value"
          aria-label={`${current()?.label ?? "Rule"} rule`}
          spellcheck={false}
          autofocus
          placeholder={current()?.placeholder}
          class="h-10 min-w-0 flex-1 border-0 bg-transparent px-3.5 font-mono text-sm outline-none placeholder:text-faint"
          value={draft()}
          onInput={(event) => onDraft(event.currentTarget.value)}
        />
      </div>
      <Show when={added() !== null && draft().trim() === ""}>
        <p id="rule-added" class="flex items-center gap-2 text-muted">
          <Icon name="check" size={15} class="shrink-0 text-keep" />
          <span>
            Added <span class="font-mono text-fg">{added()?.value}</span>, keeps{" "}
            {plural(added()?.pages ?? 0, "page")}. Type the next one.
          </span>
        </p>
      </Show>
      <Show when={draft().trim() !== ""}>
        <Show
          when={candidate().ok}
          fallback={
            <p id="rule-error" class="text-danger">
              {(() => {
                const result = candidate();
                return result.ok ? "" : result.error;
              })()}
            </p>
          }
        >
          <div id="rule-preview" class="flex flex-col gap-1">
            <span class="text-muted">
              {preview().length === 0
                ? "Matches nothing in your history yet."
                : `Keeps ${plural(preview().length, "page")} in your history.`}
            </span>
            <For each={preview().slice(0, 3)}>
              {(entry) => (
                <span class="text-xs">
                  <UrlText class="text-muted" text={shortUrl(entry.url).host} />
                  <UrlText class="text-faint" text={shortUrl(entry.url).rest} />
                </span>
              )}
            </For>
            <Show when={nearMiss()}>
              {(miss) => (
                <div class="www-hint mt-1 flex items-center gap-3 rounded-control bg-sel px-3 py-2">
                  <Icon name="info" size={15} class="shrink-0 text-muted" />
                  <span class="min-w-0 flex-1">
                    {miss().variant.includes("://www.") ? "With www." : "Without www."} it keeps{" "}
                    {plural(miss().count, "page")}:{" "}
                    <UrlText class="font-mono text-sm" text={miss().variant} />
                  </span>
                  <button type="button" class={quiet} onClick={() => onDraft(miss().variant)}>
                    Use this
                  </button>
                </div>
              )}
            </Show>
          </div>
        </Show>
      </Show>
      <div class="flex justify-end gap-2">
        <button
          type="button"
          class={[button, "cancel-rule border border-border px-4 hover:bg-sel"]}
          onClick={() => props.onCancel()}
        >
          {props.mode === "add" ? "Done" : "Cancel"}
        </button>
        <button
          type="submit"
          id={props.mode === "add" ? "add-rule-button" : "save-rule-button"}
          class={[
            button,
            "bg-fg px-4 font-medium text-bg enabled:active:scale-97 disabled:opacity-40"
          ]}
          disabled={!candidate().ok}
        >
          {props.mode === "add" ? "Add rule" : "Save"}
        </button>
      </div>
    </form>
  );
}

function chip(active: boolean): string {
  return [
    "inline-flex h-8 items-center gap-1.5 rounded-control border px-2.5 text-sm transition-colors duration-150 ease-out disabled:opacity-40",
    active ? "border-fg bg-fg text-bg" : "border-border text-muted hover:bg-sel hover:text-fg"
  ].join(" ");
}

/**
 * The keep list: pages that bulk selection, the cascade and automatic cleanup never pick. Rules
 * are added, changed and removed one at a time and saved at once; the stored text keeps comments.
 */
export function KeepListView(props: {
  source: string;
  entries: readonly HistoryEntry[];
  onChange: (source: string) => Promise<void>;
}): JSX.Element {
  const [filter, setFilter] = createSignal<RuleType | null>(null);
  /** "new" while adding, a rule's line number while editing it, null otherwise. */
  const [editing, setEditing] = createSignal<"new" | number | null>(null);
  // The list as last changed here. Changes apply to it at once rather than to the stored copy,
  // which reloads a moment later, so two quick adds never build on a stale list.
  const [source, setSource] = createSignal(untrack(() => props.source));
  createEffect(
    () => props.source,
    (stored) => {
      setSource(stored);
    },
    { defer: true }
  );
  const change = async (next: string): Promise<void> => {
    setSource(next);
    await props.onChange(next);
  };
  const lines = createMemo(() => keepListLines(source()));
  const shown = createMemo(() => {
    const only = filter();
    const rules = only === null ? lines() : lines().filter((rule) => rule.type === only);
    // A key that survives edits to other lines, so only the row that changed re-renders.
    const seen = new Map<string, number>();
    return rules.map((rule) => {
      const base = `${rule.type}:${rule.value}`;
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      return {
        line: rule.line,
        type: rule.type,
        value: rule.value,
        key: `${base}#${String(count)}`
      };
    });
  });
  // Rows that appear after the list first rendered, such as a rule just added, fade in.
  let settled = false;
  onSettled(() => {
    settled = true;
  });
  const removeRule = async (key: string, line: number): Promise<void> => {
    await foldAway(rowsFor("data-rule", [key]));
    await change(removeLine(source(), line));
  };
  const countOf = (type: RuleType): number => lines().filter((rule) => rule.type === type).length;
  const matchesOf = (line: number): number =>
    keeps(props.entries, source().split(/\r?\n/)[line - 1] ?? "").length;

  return (
    <div class="flex flex-col gap-4">
      <section class="rounded-panel border border-border bg-surface p-5">
        <h1 class="text-base font-semibold">Keep list</h1>
        <p class="text-muted">
          Selecting a whole day, hour, site or session skips these pages, and automatic cleanup
          never removes them. You can still delete one by selecting it yourself.
        </p>
      </section>

      <section class="rounded-panel border border-border bg-surface p-2">
        <div class="flex flex-wrap items-center gap-2 px-2 py-2">
          <div role="radiogroup" aria-label="Show rules of type" class="flex flex-wrap gap-1.5">
            <button
              type="button"
              role="radio"
              id="filter-all"
              aria-checked={filter() === null ? "true" : "false"}
              class={chip(filter() === null)}
              onClick={() => setFilter(null)}
            >
              All
              <span class="tabular-nums opacity-70">{lines().length}</span>
            </button>
            <For each={TYPES}>
              {(item) => (
                <button
                  type="button"
                  role="radio"
                  id={`filter-${item.type}`}
                  aria-checked={filter() === item.type ? "true" : "false"}
                  disabled={countOf(item.type) === 0}
                  class={chip(filter() === item.type)}
                  onClick={() => setFilter(item.type)}
                >
                  {item.label}
                  <span class="tabular-nums opacity-70">{countOf(item.type)}</span>
                </button>
              )}
            </For>
          </div>
          <button
            type="button"
            id="add-rule-open"
            class={[
              button,
              "ml-auto h-8 bg-fg text-sm font-medium text-bg enabled:active:scale-97 disabled:opacity-40"
            ]}
            disabled={editing() === "new"}
            onClick={() => setEditing("new")}
          >
            <Icon name="plus" size={15} />
            Add rule
          </button>
        </div>
        {/* Grows open and shrinks shut; each opening starts a fresh editor. */}
        <Expand open={editing() === "new"}>
          <RuleEditor
            mode="add"
            type={filter() ?? "site"}
            value=""
            entries={props.entries}
            onCancel={() => setEditing(null)}
            onSubmit={async (line) => {
              await change(addLine(source(), line));
            }}
          />
        </Expand>
        <Show
          when={shown().length > 0}
          fallback={
            <EmptyState
              icon="pin"
              text={
                lines().length === 0 ? "No rules yet. Nothing is kept." : "No rules of this type."
              }
            />
          }
        >
          <ul id="keep-rules" class="flex flex-col">
            <For each={shown()} keyed={(rule) => rule.key}>
              {(rule) => {
                const fresh = settled;
                return (
                  <Show
                    when={editing() === rule().line}
                    fallback={
                      <li
                        data-rule={rule().key}
                        class={[
                          "keep-rule flex items-center gap-3 rounded-row px-3 py-2 hover:bg-line",
                          fresh ? "pop-in" : ""
                        ]}
                      >
                        <span class="w-24 shrink-0">
                          <span class="rounded-chip bg-line px-1.5 py-0.5 text-xs text-muted">
                            {LABEL[rule().type]}
                          </span>
                        </span>
                        <UrlText class="min-w-0 flex-1 font-mono text-sm" text={rule().value} />
                        <span class="shrink-0 text-xs text-muted tabular-nums">
                          {plural(matchesOf(rule().line), "page")}
                        </span>
                        <button
                          type="button"
                          class={[quiet, "edit-rule"]}
                          onClick={() => setEditing(rule().line)}
                        >
                          <Icon name="pencil" size={14} class="text-muted" />
                          Edit
                        </button>
                        <ConfirmButton
                          label="Remove"
                          icon="x"
                          class="remove-rule"
                          title="Remove this rule?"
                          detail={
                            matchesOf(rule().line) === 0
                              ? "It keeps no pages in your history right now."
                              : `${plural(matchesOf(rule().line), "page")} will no longer be kept. Your history itself is not changed.`
                          }
                          onConfirm={() => void removeRule(rule().key, rule().line)}
                        />
                      </li>
                    }
                  >
                    <li>
                      <RuleEditor
                        mode="edit"
                        type={rule().type}
                        value={rule().value}
                        entries={props.entries}
                        onCancel={() => setEditing(null)}
                        onSubmit={async (line) => {
                          await change(replaceLine(source(), rule().line, line));
                          setEditing(null);
                        }}
                      />
                    </li>
                  </Show>
                );
              }}
            </For>
          </ul>
        </Show>
      </section>
    </div>
  );
}
