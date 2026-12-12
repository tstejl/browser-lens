// Browser Lens M0 spike: records events so we can answer Q1, Q2, Q3, Q5, Q7.
// Plain JS on purpose: load unpacked, no build step. Thrown away after M0.

const LOG_CAP = 3000;

let queue = Promise.resolve();
function persist(fn) {
  // Serialize storage writes so events arriving together don't overwrite each other.
  queue = queue.then(fn).catch((e) => console.error("[spike]", e));
  return queue;
}

function log(source, data) {
  const entry = { at: Date.now(), source, ...data };
  console.log("[spike]", source, data);
  return persist(async () => {
    const { log: items = [] } = await chrome.storage.local.get("log");
    items.push(entry);
    if (items.length > LOG_CAP) items.splice(0, items.length - LOG_CAP);
    await chrome.storage.local.set({ log: items });
  });
}

// ---- Ledger: in-flight chains per tab live in storage.session (survives SW restarts)
async function getTabState(tabId) {
  const key = `tab:${tabId}`;
  const got = await chrome.storage.session.get(key);
  return got[key] ?? { chain: null, lastCommittedUrl: null };
}
async function setTabState(tabId, state) {
  await chrome.storage.session.set({ [`tab:${tabId}`]: state });
}
async function saveChain(chain) {
  const { chains = [] } = await chrome.storage.local.get("chains");
  chains.push(chain);
  await chrome.storage.local.set({ chains });
}

chrome.webNavigation.onBeforeNavigate.addListener((d) => {
  if (d.frameId !== 0) return;
  log("webNavigation.onBeforeNavigate", { tabId: d.tabId, url: d.url });
  persist(async () => {
    const s = await getTabState(d.tabId);
    s.chain = { tabId: d.tabId, startedAt: d.timeStamp, startUrl: d.url, hops: [] };
    await setTabState(d.tabId, s);
  });
});

chrome.webRequest.onBeforeRedirect.addListener(
  (d) => {
    log("webRequest.onBeforeRedirect", { tabId: d.tabId, url: d.url, redirectUrl: d.redirectUrl, statusCode: d.statusCode });
    if (d.tabId < 0) return;
    persist(async () => {
      const s = await getTabState(d.tabId);
      if (!s.chain) s.chain = { tabId: d.tabId, startedAt: d.timeStamp, startUrl: d.url, hops: [] };
      s.chain.hops.push({ url: d.url, kind: "server", at: d.timeStamp });
      await setTabState(d.tabId, s);
    });
  },
  { urls: ["<all_urls>"], types: ["main_frame"] }
);

chrome.webNavigation.onCommitted.addListener((d) => {
  if (d.frameId !== 0) return;
  log("webNavigation.onCommitted", {
    tabId: d.tabId, url: d.url, transitionType: d.transitionType, transitionQualifiers: d.transitionQualifiers,
  });
  persist(async () => {
    const s = await getTabState(d.tabId);
    const chain = s.chain ?? { tabId: d.tabId, startedAt: d.timeStamp, startUrl: d.url, hops: [] };
    if (d.transitionQualifiers.includes("client_redirect") && s.lastCommittedUrl) {
      chain.hops.unshift({ url: s.lastCommittedUrl, kind: "client", at: d.timeStamp });
    }
    chain.finalUrl = d.url;
    chain.committedAt = d.timeStamp;
    chain.transitionType = d.transitionType;
    chain.transitionQualifiers = d.transitionQualifiers;
    if (chain.hops.length > 0) await saveChain(chain);
    await setTabState(d.tabId, { chain: null, lastCommittedUrl: d.url });
  });
});

chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.storage.session.remove(`tab:${tabId}`);
});

// ---- History events (Q1: does onVisited fire for hops? Q2: what does onVisitRemoved report?)
chrome.history.onVisited.addListener((item) => {
  log("history.onVisited", { url: item.url, visitCount: item.visitCount, typedCount: item.typedCount });
});
chrome.history.onVisitRemoved.addListener((removed) => {
  log("history.onVisitRemoved", { allHistory: removed.allHistory, urls: removed.urls ?? [] });
});

chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL("spike.html") });
});

log("startup", { userAgent: navigator.userAgent });
