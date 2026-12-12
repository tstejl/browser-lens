import { isKept, type KeepRule } from "../keep-list";
import { chainsEndingAt, isFinalOfOtherChain, type LedgerDb } from "../ledger/ledger-db";
import type { CascadeLookups } from "./plan";

/** True if the URL has visits the history UI shows. history.search only sees visible visits. */
export async function hasVisibleVisits(url: string): Promise<boolean> {
  const results = await chrome.history.search({ text: url, startTime: 0, maxResults: 100 });
  return results.some((item) => item.url === url);
}

export function cascadeLookups(db: LedgerDb, rules: readonly KeepRule[]): CascadeLookups {
  return {
    chainsEndingAt: (urls) => chainsEndingAt(db, urls),
    isFinalOfOtherChain: (url, excluding) => isFinalOfOtherChain(db, url, excluding),
    isKept: (url) => isKept(url, rules),
    hasVisibleVisits
  };
}
