import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, Loading, Show, untrack } from "solid-js";
import type { CascadeLogEntry, LedgerDb } from "../ledger/ledger-db";
import { parseRetention, type RetentionError } from "../retention/policy";
import {
  DATE_PATTERNS,
  DEFAULT_DATE_TIME,
  makeDateTimeFormat,
  type DateTimeFormat,
  type DateTimePrefs as DateTime
} from "../datetime";
import { debugOpen, setDebugOpen } from "../debug/panel";
import { language, t } from "../i18n";
import { dateLocale, LANGUAGE_NAMES, LANGUAGES, resolveLanguage } from "../i18n/language";
import { updateSettings, type Settings } from "../settings";
import { centerOf, revealTheme } from "../ui/reveal";
import { Icon, type IconName } from "../ui/icons";
import { UrlText } from "./url-text";
import { fmt } from "./format";
import { shortUrl } from "./short-url";
import { PageHeader } from "../ui/page-header";

const LOG_LIMIT = 20;
/** How many cleanups the log shows until it is expanded. */
const LOG_PREVIEW = 3;

/** The newest cleanups from the Ledger's log, newest first. */
async function recentCleanups(db: LedgerDb): Promise<CascadeLogEntry[]> {
  const total = await db.log.count();
  const latest = await db.log
    .orderBy("at")
    .offset(Math.max(0, total - LOG_LIMIT))
    .toArray();
  return latest.toReversed();
}

const THEMES: readonly {
  value: Settings["theme"];
  label: "system" | "light" | "dark";
  icon: IconName;
}[] = [
  { value: "system", label: "system", icon: "monitor" },
  { value: "light", label: "light", icon: "sun" },
  { value: "dark", label: "dark", icon: "moon" }
];

const BAR_POSITIONS: readonly { value: Settings["barPosition"]; label: "top" | "bottom" }[] = [
  { value: "top", label: "top" },
  { value: "bottom", label: "bottom" }
];

const BAR_STYLES: readonly { value: Settings["barStyle"]; label: "fixed" | "floating" }[] = [
  { value: "fixed", label: "fixed" },
  { value: "floating", label: "floating" }
];

const DARK_WEIGHTS: readonly { value: Settings["darkWeight"]; label: "lighter" | "regular" }[] = [
  { value: "lighter", label: "lighter" },
  { value: "regular", label: "regular" }
];

const DENSITIES: readonly { value: Settings["density"]; label: "normal" | "compact" }[] = [
  { value: "normal", label: "normal" },
  { value: "compact", label: "compact" }
];

/** The option names below, as the catalogs list them under `settings`. */
type OptionLabel =
  | "system"
  | "light"
  | "dark"
  | "top"
  | "bottom"
  | "fixed"
  | "floating"
  | "lighter"
  | "regular"
  | "normal"
  | "compact";

/** A row of mutually exclusive buttons, such as the theme. */
function Segmented<T extends string>(props: {
  id: string;
  label: string;
  options: readonly { value: T; label: OptionLabel; icon?: IconName }[];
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
            <Show when={item.icon}>{(icon) => <Icon name={icon()} size={16} />}</Show>
            {t().settings[item.label]}
          </button>
        )}
      </For>
    </div>
  );
}

/** The formatter for some date and time choices, to show an example of each. */
function examples(prefs: Partial<DateTime>): DateTimeFormat {
  return makeDateTimeFormat(
    { ...DEFAULT_DATE_TIME, ...prefs },
    dateLocale(language(), navigator.languages),
    navigator.language
  );
}

/** "y-m-d" as people write it: "YYYY-MM-DD". */
function patternName(pattern: Exclude<DateTime["date"], "system">): string {
  return pattern.toUpperCase().replace("Y", "YYYY").replace("M", "MM").replace("D", "DD");
}

/** The name of a weekday, 0 being Sunday, in the shown language. */
function weekdayName(day: number): string {
  return new Intl.DateTimeFormat(language(), { weekday: "long" }).format(
    new Date(2026, 0, 4 + day)
  );
}

/** A group of settings: a small heading over a card whose rows are divided by thin lines. */
function Group(props: { title: string; children: JSX.Element; extra?: JSX.Element }): JSX.Element {
  return (
    <section class="flex flex-col gap-2">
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
    <div class="flex flex-wrap items-center gap-x-8 gap-y-2 py-4">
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
      class="h-9 w-64 rounded-control border border-border bg-surface px-2 text-fg outline-none focus:border-accent"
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

function retentionErrorText(error: RetentionError): string {
  const { ruleDuplicate, ruleError, ruleFormat } = t().settings;
  return ruleError(error.line, error.kind === "format" ? ruleFormat : ruleDuplicate(error.site));
}

/** Why a cleanup left an address alone. The log stores the reason as plain text. */
function keptText(url: string, reason: string): string {
  const reasons: Record<string, (url: string) => string> = t().settings.logKept;
  return reasons[reason]?.(url) ?? `${url} (${reason})`;
}

const shape =
  "inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-control border px-3 transition-colors duration-150 ease-out";
const button = `${shape} border-border enabled:hover:bg-sel disabled:cursor-default disabled:opacity-40`;

function CleanupLog(props: { entries: readonly CascadeLogEntry[] }): JSX.Element {
  const [expanded, setExpanded] = createSignal(false);
  const shown = (): readonly CascadeLogEntry[] =>
    expanded() ? props.entries : props.entries.slice(0, LOG_PREVIEW);
  return (
    <Show
      when={props.entries.length > 0}
      fallback={<p class="text-muted">{t().settings.logEmpty}</p>}
    >
      <>
        <ul id="cleanup-log" class="-mx-2 flex flex-col">
          <For each={shown()}>
            {(entry) => (
              <li class="flex flex-col gap-1 rounded-row px-2 py-2 hover:bg-line">
                <div class="flex items-center gap-3">
                  <span class="font-medium">
                    {entry.trigger === "retention"
                      ? t().settings.logAutomatic
                      : t().settings.logPage}
                  </span>
                  <span class="text-xs text-muted">{fmt().whenWithDay(entry.at)}</span>
                </div>
                <For each={entry.trigger === "retention" ? [] : entry.removedUrls}>
                  {(url) => <UrlText class="text-xs text-muted" text={url} />}
                </For>
                <For each={entry.deletedHops}>
                  {(url) => (
                    <span class="flex items-center gap-2 text-xs">
                      <Icon name="hop" size={12} class="shrink-0 text-hop" />
                      <UrlText class="min-w-0" text={url} />
                    </span>
                  )}
                </For>
                <For each={entry.skipped}>
                  {(item) => (
                    <span class="flex items-center gap-2 text-xs wrap-break-word text-muted">
                      <Icon name="pin" size={12} class="shrink-0 text-keep" />
                      {keptText(
                        `${shortUrl(item.url).host}${shortUrl(item.url).rest}`,
                        item.reason
                      )}
                    </span>
                  )}
                </For>
              </li>
            )}
          </For>
        </ul>
        <Show when={props.entries.length > LOG_PREVIEW}>
          <button
            type="button"
            id="cleanup-log-toggle"
            class={`${button} mt-2 self-start text-sm`}
            aria-expanded={expanded() ? "true" : "false"}
            aria-controls="cleanup-log"
            onClick={() => setExpanded((value) => !value)}
          >
            <Icon name={expanded() ? "up" : "down"} size={16} />
            {expanded() ? t().settings.logShowFewer : t().settings.logShowAll(props.entries.length)}
          </button>
        </Show>
      </>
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
    setStatus(t().settings.savedAt(fmt().time(Date.now())));
    props.onSaved();
  };

  const runNow = async (): Promise<void> => {
    await save({ retentionRules: rules() });
    setStatus(t().settings.cleanupRunning);
    const answer: unknown = await chrome.runtime.sendMessage("run-retention");
    setStatus(answer === "done" ? t().settings.cleanupFinished : t().settings.cleanupFailed);
    props.onSaved();
  };

  const sample = new Date();
  const dateOptions = createMemo(() =>
    DATE_PATTERNS.map((pattern) => ({
      value: pattern,
      label:
        pattern === "system"
          ? t().settings.systemIs(examples({}).date(sample.getTime()))
          : `${patternName(pattern)} (${examples({ date: pattern }).date(sample.getTime())})`
    }))
  );
  const timeOptions = createMemo(() => {
    const { hour12, hour24, systemIs } = t().settings;
    return [
      {
        value: "system" as const,
        label: systemIs(examples({ time: "system" }).time(sample.getTime()))
      },
      { value: "24" as const, label: hour24(examples({ time: "24" }).time(sample.getTime())) },
      { value: "12" as const, label: hour12(examples({ time: "12" }).time(sample.getTime())) }
    ];
  });
  const weekOptions = createMemo(() => [
    {
      value: "system" as const,
      label: t().settings.systemIs(weekdayName(examples({}).weekStart))
    },
    { value: "monday" as const, label: weekdayName(1) },
    { value: "sunday" as const, label: weekdayName(0) },
    { value: "saturday" as const, label: weekdayName(6) }
  ]);
  const languageOptions = createMemo(() => [
    {
      value: "system" as const,
      label: t().settings.systemIs(LANGUAGE_NAMES[resolveLanguage("system", navigator.languages)])
    },
    ...LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))
  ]);
  const setDateTime = (change: Partial<DateTime>): Promise<void> =>
    save({ dateTime: { ...props.settings.dateTime, ...change } });

  return (
    <div class="mx-auto flex w-full max-w-180 flex-col gap-7">
      <PageHeader title={t().settings.title}>
        <span id="status" class="text-sm text-muted" aria-live="polite">
          {status()}
        </span>
      </PageHeader>

      <Group title={t().settings.deleting}>
        <Row label={t().settings.ask} detail={t().settings.askDetail} for="ask-before-deleting">
          <Switch
            id="ask-before-deleting"
            checked={props.settings.askBeforeDeleting}
            onChange={(checked) => void save({ askBeforeDeleting: checked })}
          />
        </Row>
        <Row label={t().settings.cascade} detail={t().settings.cascadeDetail} for="cascade-enabled">
          <Switch
            id="cascade-enabled"
            checked={props.settings.cascadeEnabled}
            onChange={(checked) => void save({ cascadeEnabled: checked })}
          />
        </Row>
      </Group>

      <Group title={t().settings.appearance}>
        <Row label={t().settings.theme}>
          <Segmented
            id="theme"
            label={t().settings.theme}
            options={THEMES}
            value={props.settings.theme}
            onChange={(theme, event) => void changeTheme(theme, event)}
          />
        </Row>
        <Row label={t().settings.density} detail={t().settings.densityDetail}>
          <Segmented
            id="density"
            label={t().settings.density}
            options={DENSITIES}
            value={props.settings.density}
            onChange={(density) => void save({ density })}
          />
        </Row>
        <Row label={t().settings.actionBar} detail={t().settings.actionBarDetail}>
          <Segmented
            id="bar-position"
            label={t().settings.actionBar}
            options={BAR_POSITIONS}
            value={props.settings.barPosition}
            onChange={(barPosition) => void save({ barPosition })}
          />
        </Row>
        <Row label={t().settings.barStyle} detail={t().settings.barStyleDetail}>
          <Segmented
            id="bar-style"
            label={t().settings.barStyle}
            options={BAR_STYLES}
            value={props.settings.barStyle}
            onChange={(barStyle) => void save({ barStyle })}
          />
        </Row>
        <Row
          label={t().settings.reduceTransparency}
          detail={t().settings.reduceTransparencyDetail}
          for="reduce-transparency"
        >
          <Switch
            id="reduce-transparency"
            checked={props.settings.reduceTransparency}
            onChange={(reduceTransparency) => void save({ reduceTransparency })}
          />
        </Row>
      </Group>

      {BL_DEBUG ? (
        <Group title={t().settings.debug}>
          <Row label={t().debug.panel} detail={t().debug.panelDetail} for="debug-open">
            <Switch id="debug-open" checked={debugOpen()} onChange={setDebugOpen} />
          </Row>
          <Row label={t().settings.darkWeight} detail={t().settings.darkWeightDetail}>
            <Segmented
              id="dark-weight"
              label={t().settings.darkWeight}
              options={DARK_WEIGHTS}
              value={props.settings.darkWeight}
              onChange={(darkWeight) => void save({ darkWeight })}
            />
          </Row>
        </Group>
      ) : undefined}

      <Group title={t().settings.region}>
        <Row label={t().settings.language} detail={t().settings.languageDetail} for="language">
          <Select
            id="language"
            options={languageOptions()}
            value={props.settings.language}
            onChange={(value) => void save({ language: value })}
          />
        </Row>
        <Row
          label={t().settings.dateFormat}
          detail={t().settings.dateFormatDetail}
          for="date-format"
        >
          <Select
            id="date-format"
            options={dateOptions()}
            value={props.settings.dateTime.date}
            onChange={(date) => void setDateTime({ date })}
          />
        </Row>
        <Row label={t().settings.timeFormat} for="time-format">
          <Select
            id="time-format"
            options={timeOptions()}
            value={props.settings.dateTime.time}
            onChange={(time) => void setDateTime({ time })}
          />
        </Row>
        <Row label={t().settings.weekStart} detail={t().settings.weekStartDetail} for="week-start">
          <Select
            id="week-start"
            options={weekOptions()}
            value={props.settings.dateTime.weekStart}
            onChange={(weekStart) => void setDateTime({ weekStart })}
          />
        </Row>
      </Group>

      <Group
        title={t().settings.cleanup}
        extra={
          <span
            class="inline-flex text-faint"
            title={t().settings.cleanupAbout}
            aria-label={t().settings.cleanupAboutLabel}
          >
            <Icon name="info" size={16} />
          </span>
        }
      >
        <Row
          label={t().settings.cleanupOn}
          detail={t().settings.cleanupOnDetail}
          for="retention-enabled"
        >
          <Switch
            id="retention-enabled"
            checked={props.settings.retentionEnabled}
            onChange={(checked) => void save({ retentionEnabled: checked })}
          />
        </Row>
        <div class="flex flex-col gap-2 py-4">
          <label for="retention-rules" class="font-medium">
            {t().settings.cleanupRules}
          </label>
          <p class="text-muted">{t().settings.cleanupRulesDetail}</p>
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
            <ul id="retention-errors" class="flex flex-col gap-1 text-danger">
              <For each={retention().errors}>{(error) => <li>{retentionErrorText(error)}</li>}</For>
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
              {t().settings.saveRules}
            </button>
            <button
              type="button"
              id="run-retention"
              class={button}
              disabled={retention().errors.length > 0 || !props.settings.retentionEnabled}
              onClick={() => void runNow()}
            >
              {t().settings.saveAndRun}
            </button>
          </div>
        </div>
      </Group>

      <Group title={t().settings.log}>
        <div class="py-4">
          <Loading fallback={<p class="text-muted">{t().common.loading}</p>}>
            <CleanupLog entries={log()} />
          </Loading>
        </div>
      </Group>
    </div>
  );
}
