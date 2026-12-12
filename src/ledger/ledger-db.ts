import { Dexie, type EntityTable } from "dexie";
import type { CompletedChain } from "./chain-tracker";

export interface StoredChain extends CompletedChain {
  readonly id: number;
  /** Denormalized hop URLs for the multi-entry index. */
  readonly hopUrls: readonly string[];
}

export interface CascadeLogEntry {
  readonly id: number;
  readonly at: number;
  /** What started the cleanup. Missing on entries written before retention existed. */
  readonly trigger?: "cascade" | "retention";
  readonly removedUrls: readonly string[];
  readonly deletedHops: readonly string[];
  readonly skipped: readonly { readonly url: string; readonly reason: string }[];
}

export type LedgerDb = Dexie & {
  chains: EntityTable<StoredChain, "id">;
  log: EntityTable<CascadeLogEntry, "id">;
};

export function openLedger(name = "browser-lens"): LedgerDb {
  const db = new Dexie(name) as LedgerDb;
  db.version(1).stores({
    chains: "++id, finalUrl, *hopUrls, committedAt",
    log: "++id, at"
  });
  return db;
}

export async function addChain(db: LedgerDb, chain: CompletedChain): Promise<number> {
  return db.chains.add({ ...chain, hopUrls: chain.hops.map((hop) => hop.url) });
}

export async function chainsEndingAt(
  db: LedgerDb,
  urls: readonly string[]
): Promise<StoredChain[]> {
  return db.chains
    .where("finalUrl")
    .anyOf([...urls])
    .toArray();
}

export async function isFinalOfOtherChain(
  db: LedgerDb,
  url: string,
  excludingIds: readonly number[]
): Promise<boolean> {
  const excluded = new Set(excludingIds);
  const matches = await db.chains.where("finalUrl").equals(url).primaryKeys();
  return matches.some((id) => !excluded.has(id));
}

/** Removes these hop URLs from every chain, and drops chains left without hops. */
export async function removeHops(db: LedgerDb, urls: readonly string[]): Promise<void> {
  if (urls.length === 0) return;
  const gone = new Set(urls);
  await db.transaction("rw", db.chains, async () => {
    const chains = await db.chains
      .where("hopUrls")
      .anyOf([...urls])
      .distinct()
      .toArray();
    const empty: number[] = [];
    const updated: StoredChain[] = [];
    for (const chain of chains) {
      const hops = chain.hops.filter((hop) => !gone.has(hop.url));
      if (hops.length === 0) empty.push(chain.id);
      else updated.push({ ...chain, hops, hopUrls: hops.map((hop) => hop.url) });
    }
    await db.chains.bulkDelete(empty);
    await db.chains.bulkPut(updated);
  });
}
