import type { KeepRule } from "../keep-list";
import { keepStatus } from "./bulk";
import type { HistoryEntry } from "./query";
import { trackerParams } from "./trackers";

/**
 * The kinds the Select menu offers. Every page is at least one kind:
 * - hops: the page was reached through hidden redirect hops (deleting it removes them too)
 * - trackers: its address carries tracking parameters
 * - ordinary: neither
 */
export type Kind = "ordinary" | "hops" | "trackers";
export const KINDS: readonly Kind[] = ["ordinary", "hops", "trackers"];
export const ALL_KINDS: ReadonlySet<Kind> = new Set(KINDS);

export function kindsOf(url: string, hopCount: number): Set<Kind> {
  const kinds = new Set<Kind>();
  if (hopCount > 0) kinds.add("hops");
  if (trackerParams(url).length > 0) kinds.add("trackers");
  if (kinds.size === 0) kinds.add("ordinary");
  return kinds;
}

export function kindCounts(
  entries: readonly HistoryEntry[],
  hopCount: (url: string) => number
): Record<Kind, number> {
  const counts: Record<Kind, number> = { ordinary: 0, hops: 0, trackers: 0 };
  for (const entry of entries) {
    for (const kind of kindsOf(entry.url, hopCount(entry.url))) counts[kind] += 1;
  }
  return counts;
}

export interface BulkPick {
  readonly urls: readonly string[];
  /** Pages of the picked kinds left out because they are on the keep list and clean. */
  readonly skipped: readonly string[];
}

/**
 * The pages a bulk selection picks: every page of one of the given kinds, except clean pages on the
 * keep list. Kept pages that carry trackers are included.
 */
export function pickByKinds(
  entries: readonly HistoryEntry[],
  kinds: ReadonlySet<Kind>,
  hopCount: (url: string) => number,
  rules: readonly KeepRule[]
): BulkPick {
  const urls: string[] = [];
  const skipped: string[] = [];
  for (const entry of entries) {
    const own = kindsOf(entry.url, hopCount(entry.url));
    if (![...own].some((kind) => kinds.has(kind))) continue;
    if (keepStatus(entry.url, rules) === "clean-kept") skipped.push(entry.url);
    else urls.push(entry.url);
  }
  return { urls, skipped };
}
