import type { WeekStart } from "../datetime";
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

/** The nearest earlier day that has history, skipping empty days. */
export function previousDay(days: readonly string[], current: string): string | null {
  return days.find((day) => day < current) ?? null;
}

/** The nearest later day that has history, skipping empty days. */
export function nextDay(days: readonly string[], current: string): string | null {
  return days.findLast((day) => day > current) ?? null;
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

/**
 * The hour chart shows at least this many hours, and the whole day when it fits. With less
 * room it hides, so the date and the selection bar stay on one row.
 */
export const MIN_HOURS = 4;
/** Bars are 8 to 16 px wide, 3 px apart: wide enough to click and read, never chunky. */
const MIN_BAR = 8;
const MAX_BAR = 16;
export const BAR_GAP = 3;

/** How many hours of the chart fit in `width` pixels (0: too few), and how wide each bar is. */
export function chartLayout(width: number): { hours: number; barWidth: number } {
  const fit = Math.min(24, Math.floor((width + BAR_GAP) / (MIN_BAR + BAR_GAP)));
  if (fit < MIN_HOURS) return { hours: 0, barWidth: MIN_BAR };
  const hours = fit;
  const barWidth = Math.min(
    MAX_BAR,
    Math.max(MIN_BAR, Math.floor((width - (hours - 1) * BAR_GAP) / hours))
  );
  return { hours, barWidth };
}

/**
 * The newest hour of the chart's window of `size` hours (newest first). The window stays where
 * it is while `anchor` (the hour in view) is inside it, so it does not move under the pointer;
 * otherwise it moves to put `anchor` near its top.
 */
export function hourWindowStart(size: number, anchor: number, previous: number | null): number {
  const lowest = size - 1;
  if (previous !== null && previous >= lowest && anchor <= previous && anchor > previous - size) {
    return previous;
  }
  return Math.min(23, Math.max(lowest, anchor + 1));
}

/**
 * The days of a month as calendar rows of seven, starting on `weekStart` (0 Sunday, 1 Monday,
 * 6 Saturday).
 * Cells before the first and after the last day are null.
 */
export function monthGrid(year: number, month: number, weekStart: WeekStart): (Date | null)[] {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() - weekStart + 7) % 7;
  const length = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= length; day += 1) cells.push(new Date(year, month, day));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
