import { chromium, type BrowserContext, type Page, type Worker } from "@playwright/test";
import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildExtension } from "../scripts/build-extension";

// DESIGN §11.1: long-lived pages must not leak, and no page may log an error.

let server: ReturnType<typeof Bun.serve>;
let context: BrowserContext;
let worker: Worker;
let profile: string;
let extensionId: string;
const errors: string[] = [];

beforeAll(async () => {
  server = Bun.serve({
    port: 0,
    fetch(request) {
      const { pathname } = new URL(request.url);
      if (pathname.startsWith("/r/")) return Response.redirect(`/p/${pathname.slice(3)}`, 302);
      return new Response(`<title>${pathname}</title>ok`, {
        headers: { "content-type": "text/html" }
      });
    }
  });
  const extension = await buildExtension();
  profile = mkdtempSync(path.join(os.tmpdir(), "browser-lens-stability-"));
  const executablePath = process.env["CHROME_PATH"];
  context = await chromium.launchPersistentContext(profile, {
    headless: true,
    ...(executablePath === undefined ? { channel: "chromium" } : { executablePath }),
    args: [
      `--disable-extensions-except=${extension}`,
      `--load-extension=${extension}`,
      "--no-proxy-server",
      "--js-flags=--expose-gc"
    ]
  });
  context.setDefaultTimeout(15_000);
  context.on("page", (page) => {
    page.on("pageerror", (error) => errors.push(`${page.url()}: ${error.message}`));
    page.on("console", (message) => {
      if (message.type() === "error" && page.url().startsWith("chrome-extension://")) {
        errors.push(`${page.url()}: ${message.text()}`);
      }
    });
  });
  worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
  extensionId = new URL(worker.url()).host;
  await Bun.sleep(1000);
}, 60_000);

afterAll(async () => {
  await context.close();
  await server.stop();
  rmSync(profile, { recursive: true, force: true });
});

const base = (): string => `http://localhost:${String(server.port)}`;

async function usedHeap(page: Page): Promise<number> {
  const cdp = await context.newCDPSession(page);
  try {
    await cdp.send("HeapProfiler.collectGarbage");
    await cdp.send("Performance.enable");
    const { metrics } = await cdp.send("Performance.getMetrics");
    return metrics.find((metric) => metric.name === "JSHeapUsedSize")?.value ?? 0;
  } finally {
    await cdp.detach();
  }
}

async function cycle(history: Page, round: number): Promise<void> {
  await history.locator("#tab-sessions").click();
  await history.locator("#sessions").waitFor();
  await history.locator("#tab-domains").click();
  await history.locator("#domains").waitFor();
  await history.locator("#tab-history").click();
  await history.locator("#search-open").click();
  await history.locator("#search").fill(`p/${String(round % 10)}`);
  await history.locator("#search").fill("");
  // A removal makes the page reload everything, as chrome://history or the cascade would.
  const url = `${base()}/p/${String(round)}`;
  await worker.evaluate((target) => chrome.history.deleteUrl({ url: target }), url);
  await history.locator(`li.entry a[href="${url}"]`).waitFor({ state: "detached" });
}

test("the history page doesn't grow over many refreshes and tab switches", async () => {
  const page = await context.newPage();
  // 40 pages behind redirects, so the Ledger, sessions and domains all have data.
  await Array.from({ length: 40 }, (_, index) => index).reduce(async (previous, index) => {
    await previous;
    await page.goto(`${base()}/r/${String(index)}`);
  }, Promise.resolve());

  const history = await context.newPage();
  await history.goto(`chrome-extension://${extensionId}/history/history.html`);
  await history.locator("li.entry").first().waitFor();
  // Warm up: first renders allocate caches that stay.
  await [0, 1, 2].reduce(async (previous, round) => {
    await previous;
    await cycle(history, round);
  }, Promise.resolve());
  const before = await usedHeap(history);

  await Array.from({ length: 30 }, (_, index) => index + 3).reduce(async (previous, round) => {
    await previous;
    await cycle(history, round);
  }, Promise.resolve());
  await Bun.sleep(500);
  const after = await usedHeap(history);

  // Measured: about 50-160 kB of growth over 30 reloads. Keeping every loaded entry list
  // alive (a typical leak) adds about 800 kB, so 400 kB separates the two.
  expect(after - before).toBeLessThan(400_000);
}, 120_000);

test("a restarted service worker still captures chains and cascades deletes", async () => {
  // Stop the worker as Chrome does after 30 s idle; the next event must restart it.
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const stopped = new Promise<void>((resolve) => {
    cdp.on("ServiceWorker.workerVersionUpdated", (event) => {
      if (event.versions.some((version) => version.runningStatus === "stopped")) resolve();
    });
  });
  await cdp.send("ServiceWorker.enable");
  await cdp.send("ServiceWorker.stopAllWorkers");
  await stopped;
  await cdp.detach();

  await page.goto(`${base()}/r/restart`);
  const restarted =
    context.serviceWorkers().at(-1) ?? (await context.waitForEvent("serviceworker"));
  const hop = `${base()}/r/restart`;
  const visits = async (url: string): Promise<number> =>
    restarted.evaluate(
      async (target) => (await chrome.history.getVisits({ url: target })).length,
      url
    );
  expect(await visits(hop)).toBeGreaterThan(0);

  // Only the cascade deletes hops, so the hop disappearing proves the restarted worker
  // recorded the chain and handled the removal.
  await Bun.sleep(500);
  await restarted.evaluate((url) => chrome.history.deleteUrl({ url }), `${base()}/p/restart`);
  const deadline = Date.now() + 5000;
  const waitGone = async (): Promise<number> => {
    const count = await visits(hop);
    if (count === 0 || Date.now() > deadline) return count;
    await Bun.sleep(100);
    return waitGone();
  };
  expect(await waitGone()).toBe(0);
}, 30_000);

test("no extension page logged an error", () => {
  expect(errors).toEqual([]);
});
