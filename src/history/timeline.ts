import type { HistoryEntry } from "./query";

export interface DayGroup {
  /** Local date key, e.g. "2026-12-12". */
  readonly key: string;
  readonly entries: readonly HistoryEntry[];
}

function dayKey(time: number): string {
  const date = new Date(time);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${String(date.getFullYear())}-${month}-${day}`;
}

/** Groups entries by local day of their last visit, newest day and newest entry first. */
export function groupByDay(entries: readonly HistoryEntry[]): DayGroup[] {
  const sorted = entries.toSorted((a, b) => b.lastVisitTime - a.lastVisitTime);
  const groups: { key: string; entries: HistoryEntry[] }[] = [];
  for (const entry of sorted) {
    const key = dayKey(entry.lastVisitTime);
    const last = groups.at(-1);
    if (last?.key === key) last.entries.push(entry);
    else groups.push({ key, entries: [entry] });
  }
  return groups;
}

export interface HourGroup {
  /** Local hour, 0-23. */
  readonly hour: number;
  readonly entries: readonly HistoryEntry[];
}

/** Splits one day's entries (already newest first) into local hours, newest hour first. */
export function groupByHour(entries: readonly HistoryEntry[]): HourGroup[] {
  const groups: { hour: number; entries: HistoryEntry[] }[] = [];
  for (const entry of entries) {
    const hour = new Date(entry.lastVisitTime).getHours();
    const last = groups.at(-1);
    if (last?.hour === hour) last.entries.push(entry);
    else groups.push({ hour, entries: [entry] });
  }
  return groups;
}
