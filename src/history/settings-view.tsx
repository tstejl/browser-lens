import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, Loading, Show, untrack } from "solid-js";
import type { CascadeLogEntry, LedgerDb } from "../ledger/ledger-db";
import { parseRetention } from "../retention/policy";
import {
  DATE_PATTERNS,
  DEFAULT_DATE_TIME,
  makeDateTimeFormat,
  type DateTimeFormat,
  type DateTimePrefs as DateTime
} from "../datetime";
import { updateSettings, type Settings } from "../settings";
import { centerOf, revealTheme } from "../ui/reveal";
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

const BAR_POSITIONS: readonly { value: Settings["barPosition"]; label: string }[] = [
  { value: "top", label: "Top" },
  { value: "bottom", label: "Bottom" }
];

const DARK_WEIGHTS: readonly { value: Settings["darkWeight"]; label: string }[] = [
  { value: "lighter", label: "Lighter" },
  { value: "regular", label: "Regular" }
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

/** The formatter for some date and time choices, to show an example of each. */
function examples(prefs: Partial<DateTime>): DateTimeFormat {
  return makeDateTimeFormat({ ...DEFAULT_DATE_TIME, ...prefs });
}

/** "y-m-d" as people write it: "YYYY-MM-DD". */
function patternName(pattern: DateTime["date"]): string {
  if (pattern === "system") return "System";
  return pattern.toUpperCase().replace("Y", "YYYY").replace("M", "MM").replace("D", "DD");
}

/** The name of a weekday, 0 being Sunday, in the browser's language. */
function weekdayName(day: number): string {
  return new Intl.DateTimeFormat(undefined, { weekday: "long" }).format(new Date(2026, 0, 4 + day));
}

/** A group of settings: a small heading over a card whose rows are divided by thin lines. */
function Group(props: { title: string; children: JSX.Element; extra?: JSX.Element }): JSX.Element {
  return (
    <section class="flex flex-col gap-1.5">
      <div class="flex items-center gap-2 px-1">
        <h2 class="text-sm font-semibold text-faint">{props.title}</h2>
        {props.extra}
      </div>
      <div class="flex flex-col divide-y divide-line rounded-panel border border-border bg-surface px-5">
        {props.children}
      </div>
    </section>
  );
}

/** One setting: its name and an optional sentence on the left, the control on the right. */
function Row(props: {
  label: string;
  detail?: string;
  for?: string;
  children: JSX.Element;
}): JSX.Element {
  return (
    <div class="flex flex-wrap items-center gap-x-8 gap-y-2 py-3.5">
      <div class="min-w-0 flex-1 basis-60">
        <label for={props.for} class="block font-medium">
          {props.label}
        </label>
        <Show when={props.detail}>{(detail) => <p class="text-muted">{detail()}</p>}</Show>
      </div>
      <div class="shrink-0">{props.children}</div>
    </div>
  );
}

/** An on/off switch: a checkbox drawn as a switch, so forms and tests treat it as one. */
function Switch(props: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}): JSX.Element {
  return (
    <input
      type="checkbox"
      role="switch"
      id={props.id}
      class="switch"
      checked={props.checked}
      onChange={(event) => props.onChange(event.currentTarget.checked)}
    />
  );
}

/** A dropdown of choices, each shown with an example of what it gives. */
function Select<T extends string>(props: {
  id: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}): JSX.Element {
  return (
    <select
      id={props.id}
      class="h-9 w-64 rounded-control border border-border bg-surface px-2.5 text-fg outline-none focus:border-accent"
      value={props.value}
      onChange={(event) => {
        const picked = props.options.find((item) => item.value === event.currentTarget.value);
        if (picked !== undefined) props.onChange(picked.value);
      }}
    >
      <For each={props.options}>
        {(item) => (
          <option value={item.value} selected={item.value === props.value}>
            {item.label}
          </option>
        )}
      </For>
    </select>
  );
}

const SKIP_REASON: Record<string, string> = {
  "keep-list": "on the keep list",
  "has-visible-visits": "still in your history",
  "final-of-other-chain": "a page you visited",
  "recent-visit": "visited recently"
};

const shape =
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-control border px-3 transition-colors duration-150 ease-out";
const button = `${shape} border-border enabled:hover:bg-sel disabled:cursor-default disabled:opacity-40`;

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
    const { x, y } = centerOf(event);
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

  const sample = new Date();
  const dateOptions = createMemo(() =>
    DATE_PATTERNS.map((pattern) => ({
      value: pattern,
      label: `${patternName(pattern)} (${examples({ date: pattern }).date(sample.getTime())})`
    }))
  );
  const timeOptions = createMemo(() =>
    (["system", "24", "12"] as const).map((time) => ({
      value: time,
      label: `${time === "system" ? "System" : `${time}-hour`} (${examples({ time }).time(sample.getTime())})`
    }))
  );
  const weekOptions = createMemo(() => [
    {
      value: "system" as const,
      label: `System (${weekdayName(examples({}).weekStart)})`
    },
    { value: "monday" as const, label: "Monday" },
    { value: "sunday" as const, label: "Sunday" },
    { value: "saturday" as const, label: "Saturday" }
  ]);
  const setDateTime = (change: Partial<DateTime>): Promise<void> =>
    save({ dateTime: { ...props.settings.dateTime, ...change } });

  return (
    <div class="mx-auto flex w-full max-w-180 flex-col gap-7">
      <div class="flex items-center gap-3 px-1">
        <h1 class="flex-1 text-xl font-semibold">Settings</h1>
        <span id="status" class="text-sm text-muted" aria-live="polite">
          {status()}
        </span>
      </div>

      <Group title="Deleting">
        <Row
          label="Ask before deleting two or more pages"
          detail="Deleting just one never asks."
          for="ask-before-deleting"
        >
          <Switch
            id="ask-before-deleting"
            checked={props.settings.askBeforeDeleting}
            onChange={(checked) => void save({ askBeforeDeleting: checked })}
          />
        </Row>
        <Row
          label="Also delete a page's redirects"
          detail="When you delete a page, the redirects that led to it go too."
          for="cascade-enabled"
        >
          <Switch
            id="cascade-enabled"
            checked={props.settings.cascadeEnabled}
            onChange={(checked) => void save({ cascadeEnabled: checked })}
          />
        </Row>
      </Group>

      <Group title="Appearance">
        <Row label="Theme">
          <Segmented
            id="theme"
            label="Theme"
            options={THEMES}
            value={props.settings.theme}
            onChange={(theme, event) => void changeTheme(theme, event)}
          />
        </Row>
        <Row label="Density" detail="Compact makes text and spacing smaller everywhere.">
          <Segmented
            id="density"
            label="Density"
            options={DENSITIES}
            value={props.settings.density}
            onChange={(density) => void save({ density })}
          />
        </Row>
        <Row label="Action bar" detail="Where search, filters and Delete sit in each list.">
          <Segmented
            id="bar-position"
            label="Action bar"
            options={BAR_POSITIONS}
            value={props.settings.barPosition}
            onChange={(barPosition) => void save({ barPosition })}
          />
        </Row>
      </Group>

      <Group title="Debug">
        <Row
          label="Text weight in dark mode"
          detail="Lighter offsets light text looking bolder on dark."
        >
          <Segmented
            id="dark-weight"
            label="Text weight in dark mode"
            options={DARK_WEIGHTS}
            value={props.settings.darkWeight}
            onChange={(darkWeight) => void save({ darkWeight })}
          />
        </Row>
      </Group>

      <Group title="Date and time">
        <Row
          label="Date format"
          detail="System follows the browser's language. Day headings keep the weekday."
          for="date-format"
        >
          <Select
            id="date-format"
            options={dateOptions()}
            value={props.settings.dateTime.date}
            onChange={(date) => void setDateTime({ date })}
          />
        </Row>
        <Row label="Time format" for="time-format">
          <Select
            id="time-format"
            options={timeOptions()}
            value={props.settings.dateTime.time}
            onChange={(time) => void setDateTime({ time })}
          />
        </Row>
        <Row label="Week starts on" detail="For the calendar." for="week-start">
          <Select
            id="week-start"
            options={weekOptions()}
            value={props.settings.dateTime.weekStart}
            onChange={(weekStart) => void setDateTime({ weekStart })}
          />
        </Row>
      </Group>

      <Group
        title="Automatic cleanup"
        extra={
          <span
            class="inline-flex text-faint"
            title="A redirect is deleted only if every visit to it is older than its rule, it is not on the keep list, and your normal history shows no visits to it. Runs every 15 minutes, for redirects recorded since install."
            aria-label="When a redirect is deleted automatically"
          >
            <Icon name="info" size={15} />
          </span>
        }
      >
        <Row
          label="Delete redirects after a while"
          detail="Off by default. Pages you visited are never touched."
          for="retention-enabled"
        >
          <Switch
            id="retention-enabled"
            checked={props.settings.retentionEnabled}
            onChange={(checked) => void save({ retentionEnabled: checked })}
          />
        </Row>
        <div class="flex flex-col gap-2 py-3.5">
          <label for="retention-rules" class="font-medium">
            Cleanup rules
          </label>
          <p class="text-muted">
            One per line: a site or * for every redirect, then a time in m, h or d. The most
            specific site wins.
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
              Save cleanup rules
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
      </Group>

      <Group title="Recent cleanups">
        <div class="py-3.5">
          <Loading fallback={<p class="text-muted">Loading</p>}>
            <CleanupLog entries={log()} />
          </Loading>
        </div>
      </Group>
    </div>
  );
}
