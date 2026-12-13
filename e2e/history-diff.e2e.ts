import { chromium, type BrowserContext, type Worker } from "@playwright/test";
import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import initSqlJs from "sql.js";
import { buildExtension } from "../scripts/build-extension";

// Safety net (DESIGN §11.1): reads the profile's real History file before and after the
// delete flows and checks that exactly the expected URLs, and nothing else, lost visits.

let server: ReturnType<typeof Bun.serve>;
let profile: string;
let extension: string;

const REDIRECTS: Readonly<Record<string, string>> = {
  "/shop/start": "/shop/track?utm_source=a",
  "/shop/track": "/shop/item",
  "/sso/login": "/sso/auth?state=1",
  "/sso/auth": "/app/home",
  "/shop/start2": "/kept/hop",
  "/kept/hop": "/shop/item2"
};

beforeAll(async () => {
  server = Bun.serve({
    port: 0,
    fetch(request) {
      const target = REDIRECTS[new URL(request.url).pathname];
      if (target !== undefined) return Response.redirect(target, 302);
      return new Response("<title>page</title>ok", { headers: { "content-type": "text/html" } });
    }
  });
  extension = await buildExtension();
  profile = mkdtempSync(path.join(os.tmpdir(), "browser-lens-diff-"));
}, 60_000);

afterAll(async () => {
  await server.stop();
  rmSync(profile, { recursive: true, force: true });
});

const base = (): string => `http://localhost:${String(server.port)}`;

async function launch(): Promise<{ context: BrowserContext; worker: Worker; id: string }> {
  const executablePath = process.env["CHROME_PATH"];
  const context = await chromium.launchPersistentContext(profile, {
    headless: true,
    ...(executablePath === undefined ? { channel: "chromium" } : { executablePath }),
    args: [
      `--disable-extensions-except=${extension}`,
      `--load-extension=${extension}`,
      "--no-proxy-server"
    ]
  });
  context.setDefaultTimeout(15_000);
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
  await Bun.sleep(1000);
  return { context, worker, id: new URL(worker.url()).host };
}

/** URL → visit count, read from the History file of the closed profile. */
async function historySnapshot(): Promise<Map<string, number>> {
  const sql = await initSqlJs({
    locateFile: (file) => path.join(import.meta.dir, "..", "node_modules", "sql.js", "dist", file)
  });
  const db = new sql.Database(readFileSync(path.join(profile, "Default", "History")));
  try {
    const [result] = db.exec(
      "SELECT u.url, COUNT(v.id) FROM urls u JOIN visits v ON v.url = u.id GROUP BY u.url"
    );
    const rows = result?.values ?? [];
    return new Map(rows.map(([url, count]) => [String(url), Number(count)]));
  } finally {
    db.close();
  }
}

async function waitUntil(check: () => Promise<boolean>, attemptsLeft = 50): Promise<void> {
  if ((await check()) || attemptsLeft <= 1) return;
  await Bun.sleep(100);
  return waitUntil(check, attemptsLeft - 1);
}

async function visitCount(worker: Worker, url: string): Promise<number> {
  return worker.evaluate(
    async (target) => (await chrome.history.getVisits({ url: target })).length,
    url
  );
}

async function ledgerChainCount(worker: Worker): Promise<number> {
  return worker.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const open = indexedDB.open("browser-lens");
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

test("deleting pages removes exactly them and their unprotected hops", async () => {
  // Phase 1: browse, with a keep list protecting /kept/.
  const first = await launch();
  const options = await first.context.newPage();
  await options.goto(`chrome-extension://${first.id}/history/history.html#keep-list`);
  await options.locator("#add-rule-open").click();
  await options.locator("#rule-pattern").click();
  await options.locator("#rule-value").fill("/kept/");
  await options.locator("#add-rule-button").click();
  await options.locator("li.keep-rule", { hasText: "/kept/" }).waitFor();
  const page = await first.context.newPage();
  // One at a time: each visit must finish before the next one starts.
  await ["/shop/start", "/sso/login", "/shop/start2", "/plain"].reduce(async (previous, start) => {
    await previous;
    await page.goto(`${base()}${start}`);
  }, Promise.resolve());
  await waitUntil(async () => (await ledgerChainCount(first.worker)) >= 3);
  await first.context.close();
  const before = await historySnapshot();

  // Phase 2: delete one page in our history page and one through the history API
  // (as chrome://history would).
  const second = await launch();
  const history = await second.context.newPage();
  await history.goto(`chrome-extension://${second.id}/history/history.html`);
  // The row's own Delete button removes it at once, without selecting it.
  const row = history
    .locator("li.entry")
    .filter({ has: history.locator(`a[href="${base()}/shop/item"]`) });
  await row.hover();
  await row.locator("button.row-delete").click();
  await second.worker.evaluate((url) => chrome.history.deleteUrl({ url }), `${base()}/shop/item2`);
  await waitUntil(
    async () =>
      (await visitCount(second.worker, `${base()}/shop/start`)) +
        (await visitCount(second.worker, `${base()}/shop/start2`)) ===
      0
  );
  await second.context.close();
  const after = await historySnapshot();

  const expectedGone = [
    "/shop/start",
    "/shop/track?utm_source=a",
    "/shop/item",
    "/shop/start2",
    "/shop/item2"
  ].map((p) => `${base()}${p}`);
  const gone = [...before.keys()].filter((url) => !after.has(url));
  expect(gone.toSorted()).toEqual(expectedGone.toSorted());
  // Everything else kept every visit, including the kept hop and the untouched chains.
  for (const [url, count] of after) {
    const previous = before.get(url);
    // Only our own pages, opened in phase 2, may be new.
    if (previous === undefined) expect(url.startsWith("chrome-extension://")).toBe(true);
    else expect(count).toBe(previous);
  }
  for (const kept of ["/kept/hop", "/sso/login", "/sso/auth?state=1", "/app/home", "/plain"]) {
    expect(after.has(`${base()}${kept}`)).toBe(true);
  }
}, 120_000);
