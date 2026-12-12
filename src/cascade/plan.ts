import type { StoredChain } from "../ledger/ledger-db";

/** Why a hop URL was left in history instead of being deleted. */
export type SkipReason = "keep-list" | "has-visible-visits" | "final-of-other-chain";

export interface CascadePlan {
  /** Hop URLs to remove (through deleteFromHistory). */
  readonly deleteUrls: readonly string[];
  readonly skipped: readonly { readonly url: string; readonly reason: SkipReason }[];
  /** Ledger chains to drop: their final page is gone from history. */
  readonly dropChainIds: readonly number[];
}

export interface CascadeLookups {
  /** Chains whose final page is one of the removed URLs. */
  readonly chainsEndingAt: (urls: readonly string[]) => Promise<readonly StoredChain[]>;
  /** True if a chain other than the given ones still ends at this URL. */
  readonly isFinalOfOtherChain: (url: string, excludingIds: readonly number[]) => Promise<boolean>;
  readonly isKept: (url: string) => boolean;
  /** True if the URL has visits that the history UI shows (deleteUrl would remove them too). */
  readonly hasVisibleVisits: (url: string) => Promise<boolean>;
}

/**
 * Decides which hidden hops follow a history deletion. Pure apart from the injected lookups,
 * so it can be tested without a browser.
 */
export async function planCascade(
  removedUrls: readonly string[],
  lookups: CascadeLookups
): Promise<CascadePlan> {
  if (removedUrls.length === 0) {
    return { deleteUrls: [], skipped: [], dropChainIds: [] };
  }
  const removed = new Set(removedUrls);
  const chains = await lookups.chainsEndingAt(removedUrls);
  const dropChainIds = chains.map((chain) => chain.id);
  const candidates = [
    ...new Set(chains.flatMap((chain) => chain.hops.map((hop) => hop.url)))
  ].filter((url) => !removed.has(url));

  const decisions = await Promise.all(
    candidates.map(async (url): Promise<{ url: string; reason: SkipReason | null }> => {
      if (lookups.isKept(url)) return { url, reason: "keep-list" };
      if (await lookups.isFinalOfOtherChain(url, dropChainIds)) {
        return { url, reason: "final-of-other-chain" };
      }
      if (await lookups.hasVisibleVisits(url)) return { url, reason: "has-visible-visits" };
      return { url, reason: null };
    })
  );

  const deleteUrls: string[] = [];
  const skipped: { url: string; reason: SkipReason }[] = [];
  for (const decision of decisions) {
    if (decision.reason === null) deleteUrls.push(decision.url);
    else skipped.push({ url: decision.url, reason: decision.reason });
  }
  return { deleteUrls, skipped, dropChainIds };
}
