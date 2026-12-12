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
