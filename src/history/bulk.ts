import { isKept, type KeepRule } from "../keep-list";
import type { HistoryEntry } from "./query";
import { trackerParams } from "./trackers";

export type KeepStatus = "clean-kept" | "tracked-kept" | "not-kept";

export function keepStatus(url: string, rules: readonly KeepRule[]): KeepStatus {
  if (!isKept(url, rules)) return "not-kept";
  return trackerParams(url).length > 0 ? "tracked-kept" : "clean-kept";
}

/**
 * URLs a bulk "select this day/hour" picks: everything except clean keep-list entries.
 * Kept entries that carry tracker parameters are included, matching the routine of
 * clearing a day while keeping only clean allow-listed pages.
 */
export function bulkSelectable(
  entries: readonly HistoryEntry[],
  rules: readonly KeepRule[]
): string[] {
  return entries
    .filter((entry) => keepStatus(entry.url, rules) !== "clean-kept")
    .map((entry) => entry.url);
}
