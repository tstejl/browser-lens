import { planCascade } from "./cascade/plan";
import { cascadeLookups } from "./cascade/lookups";
import { deleteFromHistory } from "./deletion/delete-from-history";
import {
  EMPTY_TAB_STATE,
  step,
  type CompletedChain,
  type NavigationEvent
} from "./ledger/chain-tracker";
import { addChain, openLedger } from "./ledger/ledger-db";
import { parseTabState } from "./ledger/tab-state-schema";
import { loadKeepRules, loadSettings } from "./settings";

// M1: capture redirect chains into the Ledger and cascade history deletions to their
// hidden hops (docs/DESIGN.md §4.1, §4.2).

const db = openLedger();
let queue: Promise<void> = Promise.resolve();

/** Serializes work so concurrent events can't interleave read-modify-write cycles. */
function enqueue(task: () => Promise<void>): void {
  queue = queue.then(task).catch((error: unknown) => {
    console.error("[browser-lens]", error);
  });
}

const tabKey = (tabId: number): string => `tab:${tabId}`;

async function recordChain(chain: CompletedChain): Promise<void> {
  await addChain(db, chain);
}

function handle(tabId: number, event: NavigationEvent): void {
  enqueue(async () => {
    const key = tabKey(tabId);
    const stored = await chrome.storage.session.get(key);
    const result = step(tabId, parseTabState(stored[key] ?? EMPTY_TAB_STATE), event);
    await chrome.storage.session.set({ [key]: result.state });
    if (result.completed !== null) {
      await recordChain(result.completed);
    }
  });
}

async function cascade(removedUrls: readonly string[]): Promise<void> {
  const settings = await loadSettings();
  if (!settings.cascadeEnabled) return;
  const rules = await loadKeepRules();
  const lookups = cascadeLookups(db, rules);
  const plan = await planCascade(removedUrls, lookups);
  if (plan.dropChainIds.length === 0) return;
  // Drop the chains first: our own deleteUrl calls fire onVisitRemoved again, and those
  // events must not find these chains a second time.
  await db.chains.bulkDelete([...plan.dropChainIds]);
  // The guard re-checks each hop just before deleting it, in case it became visible or
  // was added to the keep list since the plan was made.
  const result = await deleteFromHistory(plan.deleteUrls, "cascade-hop", lookups);
  await db.log.add({
    at: Date.now(),
    removedUrls: [...removedUrls],
    deletedHops: [...result.allowed],
    skipped: [...plan.skipped, ...result.refused]
  });
}

chrome.webNavigation.onBeforeNavigate.addListener((details) => {
  if (details.frameId !== 0) return;
  handle(details.tabId, { type: "before-navigate", url: details.url, at: details.timeStamp });
});

chrome.webRequest.onBeforeRedirect.addListener(
  (details) => {
    if (details.tabId < 0) return;
    handle(details.tabId, {
      type: "server-redirect",
      url: details.url,
      method: details.method,
      at: details.timeStamp
    });
  },
  { urls: ["<all_urls>"], types: ["main_frame"] }
);

chrome.webNavigation.onCommitted.addListener((details) => {
  if (details.frameId !== 0) return;
  handle(details.tabId, {
    type: "committed",
    url: details.url,
    clientRedirect: details.transitionQualifiers.includes("client_redirect"),
    at: details.timeStamp
  });
});

chrome.tabs.onRemoved.addListener((tabId) => {
  enqueue(() => chrome.storage.session.remove(tabKey(tabId)));
});

chrome.action.onClicked.addListener(() => {
  chrome.tabs
    .create({ url: chrome.runtime.getURL("history/history.html") })
    .catch((error: unknown) => {
      console.error("[browser-lens]", error);
    });
});

chrome.history.onVisitRemoved.addListener((removed) => {
  if (removed.allHistory) {
    // Everything is gone, hops included; the Ledger has nothing left to clean.
    enqueue(() => db.chains.clear());
    return;
  }
  // Chromium sometimes reports visit removals with no URLs (rows kept); nothing to cascade.
  const urls = removed.urls ?? [];
  if (urls.length === 0) return;
  enqueue(() => cascade(urls));
});
