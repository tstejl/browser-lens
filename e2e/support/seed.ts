import { fixtureServer, launchExtension, type Extension } from "./browser";
import { inTurn, waitUntil } from "./in-turn";
import { writeHistoryFile } from "./history-file";
import { liveChains, syntheticHistory, type SyntheticHistoryOptions } from "./synthetic-history";

export interface SeedOptions extends Partial<SyntheticHistoryOptions> {
  /** An empty or new profile folder. */
  readonly profile: string;
  readonly extension: string;
}

/**
 * Fills a profile with realistic history in two layers:
 *
 * 1. Live: Chrome visits redirect chains served by a local fixture server, with the extension
 *    installed, so its Ledger records them exactly as in real browsing (today, now).
 * 2. Backdated: weeks of synthetic history written straight into the History file while the
 *    browser is closed, as if browsed before the extension was installed. These hops are
 *    unknown to the Ledger; only Deep Scan finds them.
 *
 * Returns the fixture server, which the caller stops when done; pass its port as
 * hostsToPort to later launches so links to synthetic pages still load.
 */
export async function seedProfile(options: SeedOptions): Promise<ReturnType<typeof Bun.serve>> {
  const chains = liveChains();
  const server = fixtureServer(chains);
  const port = server.port;
  if (port === undefined) throw new Error("fixture server has no port");
  const live = await launchExtension({
    profile: options.profile,
    extension: options.extension,
    hostsToPort: port
  });
  try {
    const page = await live.context.newPage();
    await inTurn(chains, async (chain) =>
      page.goto(chain.hops[0] ?? chain.page.url, { waitUntil: "load" })
    );
    await waitForChains(live.worker, chains.length);
  } finally {
    await live.context.close();
  }
  await writeHistoryFile(
    options.profile,
    syntheticHistory({
      now: options.now ?? Date.now(),
      ...(options.days === undefined ? {} : { days: options.days }),
      ...(options.perDay === undefined ? {} : { perDay: options.perDay }),
      ...(options.seed === undefined ? {} : { seed: options.seed })
    })
  );
  return server;
}

/** Waits (up to about 10 s) until the Ledger holds `count` chains. */
async function waitForChains(worker: Extension["worker"], count: number): Promise<void> {
  const recorded = await waitUntil(async () => (await ledgerChainCount(worker)) >= count);
  if (!recorded) throw new Error(`The Ledger recorded fewer than ${String(count)} redirect chains`);
}

async function ledgerChainCount(worker: Extension["worker"]): Promise<number> {
  return worker.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const open = indexedDB.open("browser-lens");
        // Never create the database here: that would race the extension's own schema.
        open.addEventListener("upgradeneeded", () => open.transaction?.abort());
        open.addEventListener("error", (event) => {
          event.preventDefault();
          resolve(0);
        });
        open.addEventListener("success", () => {
          const db = open.result;
          if (!db.objectStoreNames.contains("chains")) {
            db.close();
            resolve(0);
            return;
          }
          const request = db.transaction("chains").objectStore("chains").count();
          request.addEventListener("success", () => {
            resolve(request.result);
            db.close();
          });
        });
      })
  );
}
