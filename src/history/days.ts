import type { HistoryEntry } from "./query";

/** Local calendar day of a timestamp, e.g. "2026-12-12". Keys sort in date order. */
export function dayKey(time: number): string {
  const date = new Date(time);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${String(date.getFullYear())}-${month}-${day}`;
}

export function keyToDate(key: string): Date {
  const [year = 1970, month = 1, day = 1] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** The days that have history, newest first. */
export function daysWithHistory(entries: readonly HistoryEntry[]): string[] {
  return [...new Set(entries.map((entry) => dayKey(entry.lastVisitTime)))].toSorted().toReversed();
}

/** The nearest earlier day that has history, skipping empty days. */
export function previousDay(days: readonly string[], current: string): string | null {
  return days.find((day) => day < current) ?? null;
}

/** The nearest later day that has history, skipping empty days. */
export function nextDay(days: readonly string[], current: string): string | null {
  return days.findLast((day) => day > current) ?? null;
}

/** One day's entries, newest first. */
export function entriesOn(entries: readonly HistoryEntry[], key: string): HistoryEntry[] {
  return entries
    .filter((entry) => dayKey(entry.lastVisitTime) === key)
    .toSorted((a, b) => b.lastVisitTime - a.lastVisitTime);
}

/** Pages per local hour, index 0 to 23. */
export function hourCounts(entries: readonly HistoryEntry[]): number[] {
  const counts = Array.from({ length: 24 }, () => 0);
  for (const entry of entries) {
    const hour = new Date(entry.lastVisitTime).getHours();
    counts[hour] = (counts[hour] ?? 0) + 1;
  }
  return counts;
}

/** "today", "yesterday", or null for older days. */
export function relativeDay(key: string, today: string): "today" | "yesterday" | null {
  if (key === today) return "today";
  const before = keyToDate(today);
  before.setDate(before.getDate() - 1);
  return key === dayKey(before.getTime()) ? "yesterday" : null;
}
