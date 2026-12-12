import type { StoredChain } from "../ledger/ledger-db";
import { retentionFor, type RetentionRule } from "./policy";

export type RetentionSkipReason = "keep-list" | "has-visible-visits" | "recent-visit";

export interface RetentionLookups {
  readonly isKept: (url: string) => boolean;
  readonly hasVisibleVisits: (url: string) => Promise<boolean>;
  /** Time of the URL's latest visit of any kind (hidden included), or null if it has none. */
  readonly latestVisit: (url: string) => Promise<number | null>;
}

export interface RetentionPlan {
  readonly deleteUrls: readonly string[];
  readonly skipped: readonly { readonly url: string; readonly reason: RetentionSkipReason }[];
}

/**
 * Picks Ledger hops whose retention has run out. A hop URL is deleted only if every visit
 * to it, hidden ones included, is older than its retention: deleteUrl removes all visits
 * of a URL, so a recent visit protects the older ones too.
 */
export async function planRetention(
  now: number,
  chains: readonly StoredChain[],
  rules: readonly RetentionRule[],
  lookups: RetentionLookups
): Promise<RetentionPlan> {
  const lastSeen = new Map<string, number>();
  for (const chain of chains) {
    for (const hop of chain.hops) {
      const at = Math.max(hop.at, chain.committedAt);
      lastSeen.set(hop.url, Math.max(lastSeen.get(hop.url) ?? 0, at));
    }
  }

  const due: { url: string; cutoff: number }[] = [];
  for (const [url, seen] of lastSeen) {
    const ms = retentionFor(url, rules);
    if (ms !== null && seen < now - ms) due.push({ url, cutoff: now - ms });
  }

  const decisions = await Promise.all(
    due.map(
      async ({ url, cutoff }): Promise<{ url: string; reason: RetentionSkipReason | null }> => {
        if (lookups.isKept(url)) return { url, reason: "keep-list" };
        const latest = await lookups.latestVisit(url);
        if (latest !== null && latest >= cutoff) return { url, reason: "recent-visit" };
        if (await lookups.hasVisibleVisits(url)) return { url, reason: "has-visible-visits" };
        return { url, reason: null };
      }
    )
  );

  const deleteUrls: string[] = [];
  const skipped: { url: string; reason: RetentionSkipReason }[] = [];
  for (const decision of decisions) {
    if (decision.reason === null) deleteUrls.push(decision.url);
    else skipped.push({ url: decision.url, reason: decision.reason });
  }
  return { deleteUrls, skipped };
}
