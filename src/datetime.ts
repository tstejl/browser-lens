/** How the person wants dates and times shown. "system" follows the browser's language. */
export interface DateTimePrefs {
  readonly time: "system" | "24" | "12";
  readonly date: "system" | "mdy" | "dmy" | "iso";
  readonly weekStart: "system" | "monday" | "sunday";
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
  /** "Dec 13, 22:07": a recent moment, without the year. */
  when(ms: number): string;
  /** "Sun, Dec 13, 22:07": like `when`, with the weekday. */
  whenWithDay(ms: number): string;
  /** "Sunday, December 13": a day's title. */
  day(date: Date): string;
  /** "Mo", "Tu": a short weekday for the calendar's column heads. */
  weekday(date: Date): string;
  /** "December 2026", for the calendar. */
  month(date: Date): string;
  /** "21:00" or "9 PM", for an hour's heading. */
  hour(hour: number): string;
  /** "21" or "9p", for the small labels under the hour chart. */
  hourShort(hour: number): string;
  /** First day of the week: 0 is Sunday, 1 is Monday. */
  readonly weekStart: 0 | 1;
  /** Whether times use a 12-hour clock. */
  readonly twelveHour: boolean;
}

const LOCALE_FOR_DATE: Record<Exclude<DateTimePrefs["date"], "system" | "iso">, string> = {
  mdy: "en-US",
  dmy: "en-GB"
};

function usesTwelveHour(locale: string | undefined): boolean {
  const cycle = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle;
  return cycle === "h12" || cycle === "h11";
}

interface WeekInfoLocale {
  getWeekInfo?: () => { firstDay: number };
  weekInfo?: { firstDay: number };
}

/** The week start of the language's region; Monday where the browser cannot tell. */
function localeWeekStart(locale: string): 0 | 1 {
  const info = new Intl.Locale(locale) as Intl.Locale & WeekInfoLocale;
  const firstDay = info.getWeekInfo?.().firstDay ?? info.weekInfo?.firstDay ?? 1;
  return firstDay === 7 ? 0 : 1;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function iso(date: Date): string {
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Builds the formatter for the given preferences. `locale` is the browser's language; tests pass
 * one so the output is fixed.
 */
export function makeDateTimeFormat(
  prefs: DateTimePrefs,
  locale: string = navigator.language
): DateTimeFormat {
  const dateLocale =
    prefs.date === "system" || prefs.date === "iso" ? locale : LOCALE_FOR_DATE[prefs.date];
  const twelveHour = prefs.time === "system" ? usesTwelveHour(locale) : prefs.time === "12";
  const clock: Intl.DateTimeFormatOptions = twelveHour
    ? { hour: "numeric", minute: "2-digit", hourCycle: "h12" }
    : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
  // Times keep the browser's language (or English for a chosen date order) for AM and PM.
  const timeFormat = new Intl.DateTimeFormat(prefs.date === "system" ? locale : dateLocale, clock);
  const time = (ms: number): string => timeFormat.format(ms);
  const shortDate = new Intl.DateTimeFormat(dateLocale, { day: "numeric", month: "short" });
  const shortDay = new Intl.DateTimeFormat(dateLocale, { weekday: "short" });
  const longDay = new Intl.DateTimeFormat(dateLocale, {
    weekday: "long",
    day: "numeric",
    month: "long"
  });
  const longWeekday = new Intl.DateTimeFormat(dateLocale, { weekday: "long" });
  const weekdayFormat = new Intl.DateTimeFormat(dateLocale, { weekday: "short" });
  const monthFormat = new Intl.DateTimeFormat(dateLocale, { month: "long", year: "numeric" });
  const dateOf = (ms: number): string =>
    prefs.date === "iso" ? iso(new Date(ms)) : shortDate.format(ms);
  return {
    time,
    when: (ms) => `${dateOf(ms)}, ${time(ms)}`,
    whenWithDay: (ms) => `${shortDay.format(ms)}, ${dateOf(ms)}, ${time(ms)}`,
    day: (date) =>
      prefs.date === "iso" ? `${longWeekday.format(date)}, ${iso(date)}` : longDay.format(date),
    month: (date) => monthFormat.format(date),
    weekday: (date) => weekdayFormat.format(date).slice(0, 2),
    hour: (hour) => {
      if (!twelveHour) return `${pad(hour)}:00`;
      return `${String(hour % 12 === 0 ? 12 : hour % 12)} ${hour < 12 ? "AM" : "PM"}`;
    },
    hourShort: (hour) => {
      if (!twelveHour) return pad(hour);
      return `${String(hour % 12 === 0 ? 12 : hour % 12)}${hour < 12 ? "a" : "p"}`;
    },
    weekStart:
      prefs.weekStart === "system" ? localeWeekStart(locale) : prefs.weekStart === "sunday" ? 0 : 1,
    twelveHour
  };
}
