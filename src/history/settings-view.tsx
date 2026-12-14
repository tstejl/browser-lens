import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, Loading, Show, untrack } from "solid-js";
import type { CascadeLogEntry, LedgerDb } from "../ledger/ledger-db";
import { parseRetention } from "../retention/policy";
import { updateSettings, type Settings } from "../settings";
import { centreOf, revealTheme } from "../ui/reveal";
import { Icon, type IconName } from "../ui/icons";
import { UrlText } from "./url-text";
import { fmt } from "./format";
import { shortUrl } from "./short-url";

const LOG_LIMIT = 20;

/** The newest cleanups from the Ledger's log, newest first. */
async function recentCleanups(db: LedgerDb): Promise<CascadeLogEntry[]> {
  const total = await db.log.count();
  const latest = await db.log
    .orderBy("at")
    .offset(Math.max(0, total - LOG_LIMIT))
    .toArray();
  return latest.toReversed();
}

const THEMES: readonly { value: Settings["theme"]; label: string; icon: IconName }[] = [
  { value: "system", label: "System", icon: "monitor" },
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" }
];

type DateTime = Settings["dateTime"];

const TIME_OPTIONS: readonly { value: DateTime["time"]; label: string }[] = [
  { value: "system", label: "System" },
  { value: "24", label: "24-hour" },
  { value: "12", label: "12-hour" }
];

const DATE_OPTIONS: readonly { value: DateTime["date"]; label: string }[] = [
  { value: "system", label: "System" },
  { value: "mdy", label: "Dec 13" },
  { value: "dmy", label: "13 Dec" },
  { value: "iso", label: "2026-12-13" }
];

const WEEK_OPTIONS: readonly { value: DateTime["weekStart"]; label: string }[] = [
  { value: "system", label: "System" },
  { value: "monday", label: "Monday" },
  { value: "sunday", label: "Sunday" }
];

const DENSITIES: readonly { value: Settings["density"]; label: string }[] = [
  { value: "normal", label: "Normal" },
  { value: "compact", label: "Compact" }
];

/** A row of mutually exclusive buttons, such as the theme. */
function Segmented<T extends string>(props: {
  id: string;
  label: string;
  options: readonly { value: T; label: string; icon?: IconName }[];
  value: T;
  onChange: (value: T, event: MouseEvent) => void;
}): JSX.Element {
  return (
    <div role="radiogroup" aria-label={props.label} class="flex flex-wrap gap-1">
      <For each={props.options}>
        {(item) => (
          <button
            type="button"
            role="radio"
            id={`${props.id}-${item.value}`}
            aria-checked={props.value === item.value ? "true" : "false"}
            class={[
              shape,
              "h-8 text-sm",
              props.value === item.value
                ? "border-fg bg-fg text-bg"
                : "border-border text-muted hover:bg-sel hover:text-fg"
            ]}
            onClick={(event) => props.onChange(item.value, event)}
          >
            <Show when={item.icon}>{(icon) => <Icon name={icon()} size={14} />}</Show>
            {item.label}
          </button>
        )}
      </For>
    </div>
  );
}

function SettingRow(props: { label: string; children: JSX.Element }): JSX.Element {
  return (
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <span class="w-28 shrink-0 font-medium">{props.label}</span>
      {props.children}
    </div>
  );
}

const SKIP_REASON: Record<string, string> = {
  "keep-list": "on the keep list",
  "has-visible-visits": "still in your history",
  "final-of-other-chain": "a page you visited",
  "recent-visit": "visited recently"
};

const card = "flex flex-col gap-4 rounded-panel border border-border bg-surface p-5";
const shape =
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-control border px-3 transition-colors duration-150 ease-out";
const button = `${shape} border-border enabled:hover:bg-sel disabled:cursor-default disabled:opacity-40`;

function Toggle(props: {
  id: string;
  label: string;
  detail: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}): JSX.Element {
  return (
    <label class="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        id={props.id}
        class="mt-0.5 size-4 accent-accent"
        checked={props.checked}
        onChange={(event) => props.onChange(event.currentTarget.checked)}
      />
      <span>
        <span class="block font-medium">{props.label}</span>
        <span class="block text-muted">{props.detail}</span>
      </span>
    </label>
  );
}

function CleanupLog(props: { entries: readonly CascadeLogEntry[] }): JSX.Element {
  return (
    <Show
      when={props.entries.length > 0}
      fallback={<p class="text-muted">Nothing has been cleaned up yet.</p>}
    >
      <ul id="cleanup-log" class="-mx-2 flex flex-col">
        <For each={props.entries}>
          {(entry) => (
            <li class="flex flex-col gap-1 rounded-row px-2 py-2 hover:bg-line">
              <div class="flex items-center gap-3">
                <span class="font-medium">
                  {entry.trigger === "retention" ? "Automatic cleanup" : "Page deleted"}
                </span>
                <span class="text-xs text-muted">{fmt().whenWithDay(entry.at)}</span>
              </div>
              <For each={entry.trigger === "retention" ? [] : entry.removedUrls}>
                {(url) => <UrlText class="text-xs text-muted" text={url} />}
              </For>
              <For each={entry.deletedHops}>
                {(url) => (
                  <span class="flex items-center gap-1.5 text-xs">
                    <Icon name="hop" size={13} class="shrink-0 text-hop" />
                    <UrlText class="min-w-0" text={url} />
                  </span>
                )}
              </For>
              <For each={entry.skipped}>
                {(item) => (
                  <span class="flex items-center gap-1.5 text-xs wrap-break-word text-muted">
                    <Icon name="pin" size={13} class="shrink-0 text-keep" />
                    Kept {shortUrl(item.url).host}
                    {shortUrl(item.url).rest}, {SKIP_REASON[item.reason] ?? item.reason}
                  </span>
                )}
              </For>
            </li>
          )}
        </For>
      </ul>
    </Show>
  );
}

/** Settings: how deleting behaves, the theme, automatic cleanup, and the cleanup log. */
export function SettingsView(props: {
  settings: Settings;
  db: LedgerDb;
  /** Changes when the log may have changed: after a refresh or a save. */
  version: number;
  onSaved: () => void;
}): JSX.Element {
  const log = createMemo(() => {
    void props.version;
    return recentCleanups(props.db);
  });
  const [status, setStatus] = createSignal("");
  // The rules being edited; seeded once, so saving another setting doesn't reset the text.
  const [rules, setRules] = createSignal(untrack(() => props.settings.retentionRules));
  const retention = createMemo(() => parseRetention(rules()));

  const changeTheme = async (theme: Settings["theme"], event: MouseEvent): Promise<void> => {
    const { x, y } = centreOf(event);
    revealTheme(theme, x, y);
    await save({ theme });
  };
  const save = async (change: Partial<Settings>): Promise<void> => {
    await updateSettings(change);
    setStatus(`Saved at ${fmt().time(Date.now())}`);
    props.onSaved();
  };

  const runNow = async (): Promise<void> => {
    await save({ retentionRules: rules() });
    setStatus("Running cleanup");
    const answer: unknown = await chrome.runtime.sendMessage("run-retention");
    setStatus(answer === "done" ? "Cleanup finished" : "Cleanup failed");
    props.onSaved();
  };

  return (
    <div class="flex flex-col gap-4">
      <div class="flex items-center gap-3 px-1">
        <h1 class="flex-1 text-base font-semibold">Settings</h1>
        <span id="status" class="text-sm text-muted" aria-live="polite">
          {status()}
        </span>
      </div>

      <section class={card}>
        <h2 class="text-base font-semibold">Deleting</h2>
        <Toggle
          id="ask-before-deleting"
          label="Ask before deleting two or more entries"
          detail="A small confirmation opens under Delete. A single entry always goes at once."
          checked={props.settings.askBeforeDeleting}
          onChange={(checked) => void save({ askBeforeDeleting: checked })}
        />
        <Toggle
          id="cascade-enabled"
          label="Remove hidden hops with their page"
          detail="When a page is deleted, the redirects that led to it are deleted too."
          checked={props.settings.cascadeEnabled}
          onChange={(checked) => void save({ cascadeEnabled: checked })}
        />
      </section>

      <section class={card}>
        <h2 class="text-base font-semibold">Appearance</h2>
        <div class="flex flex-col gap-3">
          <SettingRow label="Theme">
            <Segmented
              id="theme"
              label="Theme"
              options={THEMES}
              value={props.settings.theme}
              onChange={(theme, event) => void changeTheme(theme, event)}
            />
          </SettingRow>
          <SettingRow label="Density">
            <Segmented
              id="density"
              label="Density"
              options={DENSITIES}
              value={props.settings.density}
              onChange={(density) => void save({ density })}
            />
          </SettingRow>
        </div>
      </section>

      <section class={card}>
        <h2 class="text-base font-semibold">Date and time</h2>
        <div class="flex flex-col gap-3">
          <SettingRow label="Time">
            <Segmented
              id="time"
              label="Time"
              options={TIME_OPTIONS}
              value={props.settings.dateTime.time}
              onChange={(time) => void save({ dateTime: { ...props.settings.dateTime, time } })}
            />
            <span class="text-sm text-muted">{fmt().time(Date.now())}</span>
          </SettingRow>
          <SettingRow label="Date">
            <Segmented
              id="date"
              label="Date"
              options={DATE_OPTIONS}
              value={props.settings.dateTime.date}
              onChange={(date) => void save({ dateTime: { ...props.settings.dateTime, date } })}
            />
            <span class="text-sm text-muted">{fmt().day(new Date())}</span>
          </SettingRow>
          <SettingRow label="Week starts">
            <Segmented
              id="week"
              label="Week starts"
              options={WEEK_OPTIONS}
              value={props.settings.dateTime.weekStart}
              onChange={(weekStart) =>
                void save({ dateTime: { ...props.settings.dateTime, weekStart } })
              }
            />
          </SettingRow>
        </div>
      </section>

      <section class={card}>
        <div class="flex items-center gap-2">
          <h2 class="text-base font-semibold">Automatic cleanup</h2>
          <span
            class="inline-flex text-faint"
            title="A hop is deleted only if every visit to it is older than its rule, it is not on the keep list, and the history page shows no visits to it. Runs every 15 minutes, for hops recorded since install."
            aria-label="When a hop is deleted automatically"
          >
            <Icon name="info" size={15} />
          </span>
        </div>
        <Toggle
          id="retention-enabled"
          label="Delete hidden hops automatically after a while"
          detail="Off by default. Pages you visited are never touched, only the hops that led to them."
          checked={props.settings.retentionEnabled}
          onChange={(checked) => void save({ retentionEnabled: checked })}
        />
        <div class="flex flex-col gap-2">
          <label for="retention-rules" class="font-medium">
            Rules
          </label>
          <p class="text-muted">
            One per line: a domain or * for every hop, then a time in m, h or d. The most specific
            domain wins.
          </p>
          <textarea
            id="retention-rules"
            spellcheck={false}
            rows={4}
            placeholder={"* 7d\naccounts.google.com 1h"}
            class="rounded-control border border-border bg-bg px-3 py-2 font-mono text-sm outline-none placeholder:text-faint focus:border-accent"
            value={rules()}
            onInput={(event) => setRules(event.currentTarget.value)}
          />
          <Show when={retention().errors.length > 0}>
            <ul id="retention-errors" class="flex flex-col gap-0.5 text-danger">
              <For each={retention().errors}>
                {(error) => (
                  <li>
                    Line {error.line}: {error.message}
                  </li>
                )}
              </For>
            </ul>
          </Show>
          <div class="flex gap-2">
            <button
              type="button"
              id="save"
              class={button}
              disabled={retention().errors.length > 0}
              onClick={() => void save({ retentionRules: rules() })}
            >
              Save rules
            </button>
            <button
              type="button"
              id="run-retention"
              class={button}
              disabled={retention().errors.length > 0 || !props.settings.retentionEnabled}
              onClick={() => void runNow()}
            >
              Save and run now
            </button>
          </div>
        </div>
      </section>

      <section class={card}>
        <h2 class="text-base font-semibold">Recent cleanups</h2>
        <Loading fallback={<p class="text-muted">Loading</p>}>
          <CleanupLog entries={log()} />
        </Loading>
      </section>
    </div>
  );
}
