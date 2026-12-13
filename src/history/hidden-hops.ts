import { createEffect, createSignal } from "solid-js";
import { cascadeLookups } from "../cascade/lookups";
import { planCascade } from "../cascade/plan";
import type { KeepRule } from "../keep-list";
import type { LedgerDb } from "../ledger/ledger-db";

/**
 * Hidden hops the cascade will remove with `pages`: the same plan the service worker runs, so
 * hops on the keep list or still reached from other pages are not counted. 0 while the cascade
 * is off.
 */
export function createHiddenHopCount(source: {
  db: LedgerDb;
  rules: () => readonly KeepRule[];
  cascade: () => boolean;
  pages: () => readonly string[];
}): () => number {
  const [hiddenHops, setHiddenHops] = createSignal(0);
  let planRun = 0;
  createEffect(
    () => [...source.pages()],
    (pages) => {
      const run = ++planRun;
      if (pages.length === 0 || !source.cascade()) {
        setHiddenHops(0);
        return;
      }
      const count = async (): Promise<number> => {
        try {
          return (await planCascade(pages, cascadeLookups(source.db, source.rules()))).deleteUrls
            .length;
        } catch {
          return 0;
        }
      };
      // oxlint-disable-next-line typescript/no-floating-promises -- count() never rejects.
      count().then((value) => {
        if (run === planRun) setHiddenHops(value);
        return value;
      });
    }
  );
  return hiddenHops;
}
