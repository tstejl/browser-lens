import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, Show } from "solid-js";
import {
  addLine,
  isKept,
  keepListLines,
  parseKeepList,
  removeLine,
  ruleLine,
  type RuleType
} from "../keep-list";
import type { HistoryEntry } from "./query";
import { shortUrl } from "./short-url";

const TYPES: readonly {
  type: RuleType;
  label: string;
  placeholder: string;
  explains: string;
}[] = [
  {
    type: "site",
    label: "Site",
    placeholder: "example.com",
    explains: "Keeps every page of the site and its subdomains."
  },
  {
    type: "starts-with",
    label: "Starts with",
    placeholder: "https://example.com/docs/",
    explains: "Keeps every address that starts with this, including ones with extra parameters."
  },
  {
    type: "exact",
    label: "Exact",
    placeholder: "https://example.com/page?id=1",
    explains: "Keeps only this exact address. The same page with other parameters is not kept."
  },
  {
    type: "pattern",
    label: "Pattern",
    placeholder: "token=\\w+",
    explains: "Keeps every address that matches this regular expression."
  }
];

const LABEL: Record<RuleType, string> = {
  site: "Site",
  "starts-with": "Starts with",
  exact: "Exact",
  pattern: "Pattern"
};

function plural(count: number, one: string, many = `${one}s`): string {
  return `${String(count)} ${count === 1 ? one : many}`;
}

const button =
  "inline-flex h-9 shrink-0 items-center justify-center rounded-control px-3 transition-colors duration-150 ease-out";

/**
 * The keep list: pages that bulk selection, the cascade and automatic cleanup never pick. Rules
 * are added and removed here one at a time and saved at once; the stored text keeps comments.
 */
export function KeepListView(props: {
  source: string;
  entries: readonly HistoryEntry[];
  onChange: (source: string) => Promise<void>;
}): JSX.Element {
  const [type, setType] = createSignal<RuleType>("site");
  const [draft, setDraft] = createSignal("");
  const lines = createMemo(() => keepListLines(props.source));
  const candidate = createMemo(() => ruleLine(type(), draft()));
  const current = (): (typeof TYPES)[number] | undefined =>
    TYPES.find((item) => item.type === type());

  /** History pages the typed rule would keep. */
  const preview = createMemo(() => {
    const result = candidate();
    if (!result.ok) return [];
    const rules = parseKeepList(result.line).rules;
    return props.entries.filter((entry) => isKept(entry.url, rules));
  });
  const matchesOf = (line: number): number => {
    const rules = parseKeepList(props.source.split(/\r?\n/)[line - 1] ?? "").rules;
    return props.entries.filter((entry) => isKept(entry.url, rules)).length;
  };

  const add = async (): Promise<void> => {
    const result = candidate();
    if (!result.ok) return;
    await props.onChange(addLine(props.source, result.line));
    setDraft("");
  };

  const submit = async (event: SubmitEvent): Promise<void> => {
    event.preventDefault();
    await add();
  };

  return (
    <div class="flex flex-col gap-4">
      <section class="flex flex-col gap-4 rounded-panel border border-border bg-surface p-5">
        <div>
          <h1 class="text-base font-semibold">Keep list</h1>
          <p class="text-muted">
            Selecting a whole day, hour, domain or session skips these pages, and automatic cleanup
            never removes them. You can still delete one by ticking it yourself.
          </p>
        </div>
        <form id="add-rule" class="flex flex-col gap-3" onSubmit={(event) => void submit(event)}>
          <div role="radiogroup" aria-label="Rule type" class="flex gap-1">
            <For each={TYPES}>
              {(item) => (
                <button
                  type="button"
                  role="radio"
                  id={`rule-${item.type}`}
                  aria-checked={type() === item.type ? "true" : "false"}
                  class={[
                    button,
                    "h-8 border text-sm",
                    type() === item.type
                      ? "border-fg bg-fg text-bg"
                      : "border-border text-muted hover:bg-sel hover:text-fg"
                  ]}
                  onClick={() => setType(item.type)}
                >
                  {item.label}
                </button>
              )}
            </For>
          </div>
          <p class="text-muted">{current()?.explains}</p>
          <div class="flex gap-2">
            <input
              id="rule-value"
              aria-label="Rule"
              spellcheck={false}
              placeholder={current()?.placeholder}
              class="h-9 min-w-0 flex-1 rounded-control border border-border bg-bg px-3 font-mono text-sm outline-none placeholder:text-faint focus:border-accent"
              value={draft()}
              onInput={(event) => setDraft(event.currentTarget.value)}
            />
            <button
              type="submit"
              id="add-rule-button"
              class={[button, "bg-fg font-medium text-bg disabled:opacity-40"]}
              disabled={!candidate().ok}
            >
              Add rule
            </button>
          </div>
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
                    <span class="text-xs break-all">
                      <span class="text-muted">{shortUrl(entry.url).host}</span>
                      <span class="text-faint">{shortUrl(entry.url).rest}</span>
                    </span>
                  )}
                </For>
              </div>
            </Show>
          </Show>
        </form>
      </section>

      <section class="rounded-panel border border-border bg-surface p-2">
        <div class="flex items-center gap-3 px-3 py-2">
          <h2 class="text-base font-semibold">Rules</h2>
          <span class="text-sm text-faint">{plural(lines().length, "rule")}</span>
        </div>
        <Show
          when={lines().length > 0}
          fallback={<p class="px-3 pb-3 text-muted">No rules yet. Nothing is kept.</p>}
        >
          <ul id="keep-rules" class="flex flex-col">
            <For each={lines()}>
              {(rule) => (
                <li class="keep-rule flex items-center gap-3 rounded-row px-3 py-2 hover:bg-line">
                  <span class="w-24 shrink-0">
                    <span class="rounded-chip bg-line px-1.5 py-0.5 text-xs text-muted">
                      {LABEL[rule.type]}
                    </span>
                  </span>
                  <span class="min-w-0 flex-1 font-mono text-sm break-all">{rule.value}</span>
                  <span class="shrink-0 text-xs text-muted tabular-nums">
                    {plural(matchesOf(rule.line), "page")}
                  </span>
                  <button
                    type="button"
                    class={[button, "remove-rule h-8 border border-border text-sm hover:bg-sel"]}
                    onClick={() => void props.onChange(removeLine(props.source, rule.line))}
                  >
                    Remove
                  </button>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </section>
    </div>
  );
}
