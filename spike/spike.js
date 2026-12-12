const $ = (id) => document.getElementById(id);
const out = (msg) => { $("out").textContent = `${new Date().toLocaleTimeString()}  ${msg}\n` + $("out").textContent; };
const yesNo = (v) => v === undefined ? "?" : `<span class="${v ? "yes" : "no"}">${v ? "yes" : "no"}</span>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

let probes = {}; // hopUrl -> { visits, search }

function support() {
  const checks = {
    "chrome.history": !!chrome.history,
    "chrome.webRequest (observe)": !!chrome.webRequest?.onBeforeRedirect,
    "chrome.webNavigation": !!chrome.webNavigation?.onCommitted,
    "chrome.sidePanel": !!chrome.sidePanel,
    "chrome.storage.session": !!chrome.storage?.session,
  };
  $("support").innerHTML = "<table>" + Object.entries(checks)
    .map(([k, v]) => `<tr><td>${k}</td><td>${yesNo(v)}</td></tr>`).join("") + "</table>"
    + `<p>${esc(navigator.userAgent)}</p>`;
}

async function render() {
  const { log = [], chains = [] } = await chrome.storage.local.get(["log", "chains"]);
  const visited = new Set(log.filter((e) => e.source === "history.onVisited").map((e) => e.url));
  const rows = [];
  for (const c of chains.slice().reverse()) {
    for (const h of c.hops) {
      const p = probes[h.url] ?? {};
      rows.push(`<tr><td class="url">${esc(c.finalUrl)}</td><td class="url">${esc(h.url)}</td><td>${h.kind}</td>
        <td>${yesNo(visited.has(h.url))}</td>
        <td>${p.visits === undefined ? "?" : p.visits}</td>
        <td>${yesNo(p.search)}</td>
        <td><button data-url="${esc(h.url)}">use</button></td></tr>`);
    }
  }
  $("hops").querySelector("tbody").innerHTML = rows.join("") || "<tr><td colspan=7>No chains yet. Browse a site that redirects.</td></tr>";
  $("log").textContent = log.slice().reverse().slice(0, 400)
    .map((e) => `${new Date(e.at).toLocaleTimeString()}  ${e.source}  ${JSON.stringify({ ...e, at: undefined, source: undefined })}`)
    .join("\n");
}

async function probe() {
  const { chains = [] } = await chrome.storage.local.get("chains");
  const urls = [...new Set(chains.flatMap((c) => c.hops.map((h) => h.url)))];
  probes = {};
  for (const url of urls) {
    const visits = await chrome.history.getVisits({ url });
    const found = await chrome.history.search({ text: url, startTime: 0, maxResults: 100 });
    probes[url] = { visits: visits.length, search: found.some((r) => r.url === url) };
  }
  out(`Probed ${urls.length} hop URL(s).`);
  await render();
}

$("refresh").onclick = render;
$("probe").onclick = probe;
$("probe2").onclick = probe;
$("clear").onclick = async () => { await chrome.storage.local.remove(["log", "chains"]); probes = {}; out("Cleared spike data."); render(); };
$("hops").onclick = (e) => { const u = e.target?.dataset?.url; if (u) $("url").value = u; };
$("del").onclick = async () => {
  const url = $("url").value.trim(); if (!url) return;
  const before = (await chrome.history.getVisits({ url })).length;
  await chrome.history.deleteUrl({ url });
  const after = (await chrome.history.getVisits({ url })).length;
  out(`deleteUrl ${url}: getVisits before=${before}, after=${after}`);
};
$("visits").onclick = async () => {
  const url = $("url").value.trim(); if (!url) return;
  const v = await chrome.history.getVisits({ url });
  out(`getVisits ${url}: ${v.length} visit(s) ${JSON.stringify(v.map((x) => x.transition))}`);
};
$("range").onclick = async () => {
  const endTime = Date.now();
  await chrome.history.deleteRange({ startTime: endTime - 15 * 60 * 1000, endTime });
  out("deleteRange: last 15 minutes. Now click 'Re-probe hops after delete'.");
};
chrome.storage.onChanged.addListener((_, area) => { if (area === "local") render(); });

support();
render();
