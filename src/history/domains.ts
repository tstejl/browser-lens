import type { HistoryEntry } from "./query";

export interface DomainSummary {
  readonly host: string;
  readonly pages: number;
  readonly lastVisit: number;
  /** Hidden hops the Ledger holds for chains that ended on this host. */
  readonly hiddenHops: number;
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
}

/** Per-host page counts, most pages first (ties: most recent first). */
export function summarizeDomains(
  entries: readonly HistoryEntry[],
  hiddenHopsByHost: ReadonlyMap<string, number>
): DomainSummary[] {
  const byHost = new Map<string, { pages: number; lastVisit: number }>();
  for (const entry of entries) {
    const host = hostOf(entry.url);
    if (host === "") continue;
    const current = byHost.get(host) ?? { pages: 0, lastVisit: 0 };
    byHost.set(host, {
      pages: current.pages + 1,
      lastVisit: Math.max(current.lastVisit, entry.lastVisitTime)
    });
  }
  return [...byHost.entries()]
    .map(([host, value]) => ({
      host,
      pages: value.pages,
      lastVisit: value.lastVisit,
      hiddenHops: hiddenHopsByHost.get(host) ?? 0
    }))
    .toSorted((a, b) => b.pages - a.pages || b.lastVisit - a.lastVisit);
}
