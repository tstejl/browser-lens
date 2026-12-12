import {
  EMPTY_TAB_STATE,
  step,
  type CompletedChain,
  type NavigationEvent
} from "./ledger/chain-tracker";
import { parseTabState } from "./ledger/tab-state-schema";

// M1 skeleton: capture redirect chains into storage. Cascade delete and the
// IndexedDB Ledger come next (docs/DESIGN.md §4).

let queue: Promise<void> = Promise.resolve();

/** Serializes storage read-modify-write cycles so concurrent events can't clobber each other. */
function enqueue(task: () => Promise<void>): void {
  queue = queue.then(task).catch((error: unknown) => {
    console.error("[browser-lens]", error);
  });
}

const tabKey = (tabId: number): string => `tab:${tabId}`;

async function appendChain(chain: CompletedChain): Promise<void> {
  const stored = await chrome.storage.local.get("pendingChains");
  const existing: unknown = stored["pendingChains"];
  const chains: unknown[] = Array.isArray(existing) ? existing : [];
  await chrome.storage.local.set({ pendingChains: [...chains, chain] });
}

function handle(tabId: number, event: NavigationEvent): void {
  enqueue(async () => {
    const key = tabKey(tabId);
    const stored = await chrome.storage.session.get(key);
    const result = step(tabId, parseTabState(stored[key] ?? EMPTY_TAB_STATE), event);
    await chrome.storage.session.set({ [key]: result.state });
    if (result.completed !== null) {
      await appendChain(result.completed);
    }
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
