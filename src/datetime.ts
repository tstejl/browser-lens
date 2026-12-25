/** How the person wants dates and times shown. "system" follows the browser. */
export interface DateTimePrefs {
  readonly time: "system" | "24" | "12";
  readonly date: DatePattern;
  readonly weekStart: "system" | "monday" | "sunday" | "saturday";
}

/** "system", or a numeric pattern: year, month and day in that order, with that separator. */
export type DatePattern = "system" | "y-m-d" | "y/m/d" | "d/m/y" | "m/d/y" | "d.m.y";

export const DATE_PATTERNS: readonly DatePattern[] = [
  "system",
  "y-m-d",
  "y/m/d",
  "d/m/y",
  "m/d/y",
  "d.m.y"
];

/** Formats a date with a numeric pattern, for example "d.m.y" gives "13.12.2026". */
export function numericDate(date: Date, pattern: Exclude<DatePattern, "system">): string {
  const separator = pattern[1] ?? "-";
  const parts: Record<string, string> = {
    y: String(date.getFullYear()),
    m: pad(date.getMonth() + 1),
    d: pad(date.getDate())
  };
  return pattern
    .split(separator)
    .map((part) => parts[part] ?? "")
    .join(separator);
}

export const DEFAULT_DATE_TIME: DateTimePrefs = {
  time: "system",
  date: "system",
  weekStart: "system"
};

/** Every date and time the UI shows, formatted one consistent way. */
export interface DateTimeFormat {
  /** "22:07" or "10:07 PM". */
  time(ms: number): string;
  /** "Dec 13", or the chosen numeric pattern such as "2026-12-13". */
  date(ms: number): string;
  /** "Dec 13, 22:07": a recent moment, without the year. */
  when(ms: number): string;
  /** "Sun, Dec 13, 22:07": like `when`, with the weekday. */
  whenWithDay(ms: number): string;
  /** "Sunday, December 13": a day's title. */
  day(date: Date): string;
  /** "Mo", "Tu", or "月" in Japanese: a short weekday for the calendar's column heads. */
  weekday(date: Date): string;
  /** "December 2026", for the calendar. */
  month(date: Date): string;
  /** "21:00" or "9 PM", for an hour's heading. */
  hour(hour: number): string;
  /** "21" or "9p", for the small labels under the hour chart. */
  hourShort(hour: number): string;
  /** First day of the week: 0 is Sunday, 1 is Monday, 6 is Saturday. */
  readonly weekStart: WeekStart;
  /** Whether times use a 12-hour clock. */
  readonly twelveHour: boolean;
}

export type WeekStart = 0 | 1 | 6;

function usesTwelveHour(locale: string | undefined): boolean {
  const cycle = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle;
  return cycle === "h12" || cycle === "h11";
}

interface WeekInfoLocale {
  getWeekInfo?: () => { firstDay: number };
  weekInfo?: { firstDay: number };
}

/** The week start of the language's region; Monday where the browser cannot tell. */
function localeWeekStart(locale: string): WeekStart {
  const info = new Intl.Locale(locale) as Intl.Locale & WeekInfoLocale;
  const firstDay = info.getWeekInfo?.().firstDay ?? info.weekInfo?.firstDay ?? 1;
  if (firstDay === 7) return 0;
  return firstDay === 6 ? 6 : 1;
}

const WEEK_START: Record<Exclude<DateTimePrefs["weekStart"], "system">, WeekStart> = {
  monday: 1,
  sunday: 0,
  saturday: 6
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** Japanese and Chinese set the date, the weekday and the time side by side, without commas. */
function isCjk(locale: string): boolean {
  return /^(?:ja|zh)\b/u.test(locale);
}

/**
 * Builds the formatter for the given preferences. `locale` is the language dates are written in.
 * `systemLocale` is the browser's own language, whose region decides the clock and the week start
 * for "system": someone in London reading the UI in Japanese keeps a week that starts on Monday.
 * Tests pass both so the output is fixed.
 */
export function makeDateTimeFormat(
  prefs: DateTimePrefs,
  locale: string = navigator.language,
  systemLocale: string = locale
): DateTimeFormat {
  const pattern = prefs.date;
  const cjk = isCjk(locale);
  const twelveHour = prefs.time === "system" ? usesTwelveHour(systemLocale) : prefs.time === "12";
  // Midnight is 午前0時 in Japanese, not 12.
  const hourCycle = locale.startsWith("ja") ? "h11" : "h12";
  const clock: Intl.DateTimeFormatOptions = twelveHour
    ? { hour: "numeric", minute: "2-digit", hourCycle }
    : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
  const timeFormat = new Intl.DateTimeFormat(locale, clock);
  const time = (ms: number): string => timeFormat.format(ms);
  const hourFormat = new Intl.DateTimeFormat(locale, { hour: "numeric", hourCycle });
  const shortDate = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });
  const shortDay = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const shortDateWithDay = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short"
  });
  const longDay = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long"
  });
  const longWeekday = new Intl.DateTimeFormat(locale, { weekday: "long" });
  const narrowWeekday = new Intl.DateTimeFormat(locale, { weekday: "narrow" });
  const monthFormat = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" });
  const dateOf = (ms: number): string =>
    pattern === "system" ? shortDate.format(ms) : numericDate(new Date(ms), pattern);
  const dateWithDay = (ms: number): string => {
    if (!cjk) return `${shortDay.format(ms)}, ${dateOf(ms)}`;
    if (pattern === "system") return shortDateWithDay.format(ms);
    const weekday = shortDay.format(ms);
    return locale.startsWith("ja") ? `${dateOf(ms)}(${weekday})` : `${dateOf(ms)} ${weekday}`;
  };
  const beforeTime = cjk ? " " : ", ";
  return {
    time,
    date: dateOf,
    when: (ms) => `${dateOf(ms)}${beforeTime}${time(ms)}`,
    whenWithDay: (ms) => `${dateWithDay(ms)}${beforeTime}${time(ms)}`,
    day: (date) => {
      if (pattern === "system") return longDay.format(date);
      const numeric = numericDate(date, pattern);
      const weekday = longWeekday.format(date);
      return cjk ? `${numeric} ${weekday}` : `${weekday}, ${numeric}`;
    },
    month: (date) => monthFormat.format(date),
    weekday: (date) => (cjk ? narrowWeekday.format(date) : shortDay.format(date).slice(0, 2)),
    hour: (hour) =>
      twelveHour ? hourFormat.format(new Date(2026, 0, 1, hour)) : `${pad(hour)}:00`,
    hourShort: (hour) => {
      // "午後9" does not fit under a bar, so Japanese and Chinese count these labels to 23.
      if (!twelveHour || cjk) return pad(hour);
      return `${String(hour % 12 === 0 ? 12 : hour % 12)}${hour < 12 ? "a" : "p"}`;
    },
    weekStart:
      prefs.weekStart === "system" ? localeWeekStart(systemLocale) : WEEK_START[prefs.weekStart],
    twelveHour
  };
}
