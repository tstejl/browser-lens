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

/** What selecting whole groups (domains, sessions) selects. */
export interface GroupPick {
  /** Pages to delete, each once, in group order. */
  readonly urls: readonly string[];
  /** Clean keep-list pages in the selected groups, which are left out. */
  readonly skippedKept: number;
}

/**
 * What selecting whole groups picks: every page of a selected group except clean
 * keep-list pages, as for a day or an hour. Groups that are not selected add nothing.
 */
export function pickGroups(
  groups: readonly { readonly id: string; readonly entries: readonly HistoryEntry[] }[],
  selectedIds: ReadonlySet<string>,
  rules: readonly KeepRule[]
): GroupPick {
  const urls = new Set<string>();
  let skippedKept = 0;
  for (const group of groups) {
    if (!selectedIds.has(group.id)) continue;
    const pickable = bulkSelectable(group.entries, rules);
    for (const url of pickable) urls.add(url);
    skippedKept += group.entries.length - pickable.length;
  }
  return { urls: [...urls], skippedKept };
}
