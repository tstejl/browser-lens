import { chromium, type BrowserContext, type Worker } from "@playwright/test";
import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildExtension } from "../scripts/build-extension";

// Loads the built extension into Chromium and checks that real redirects are captured.
// Set CHROME_PATH to use an installed Chrome instead of Playwright's Chromium.

let server: ReturnType<typeof Bun.serve>;
let context: BrowserContext;
let worker: Worker;
let profile: string;

beforeAll(async () => {
  server = Bun.serve({
    port: 0,
    fetch(request) {
      const { pathname } = new URL(request.url);
      if (pathname === "/start") return Response.redirect("/middle?utm_source=x", 302);
      if (pathname === "/middle") return Response.redirect("/final", 301);
      return new Response("<title>final</title>ok", { headers: { "content-type": "text/html" } });
    }
  });
  const extension = await buildExtension();
  profile = mkdtempSync(path.join(os.tmpdir(), "browser-lens-e2e-"));
  const executablePath = process.env["CHROME_PATH"];
  context = await chromium.launchPersistentContext(profile, {
    headless: true,
    // Playwright's default headless shell cannot load extensions; "chromium" uses new headless.
    ...(executablePath === undefined ? { channel: "chromium" } : { executablePath }),
    args: [
      `--disable-extensions-except=${extension}`,
      `--load-extension=${extension}`,
      "--no-proxy-server"
    ]
  });
  context.setDefaultTimeout(15_000);
  worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
  // Let the freshly installed service worker finish registering its listeners.
  await Bun.sleep(1000);
}, 60_000);

afterAll(async () => {
  await context.close();
  await server.stop();
  rmSync(profile, { recursive: true, force: true });
});

async function readChains(attemptsLeft: number): Promise<unknown> {
  const chains = await worker.evaluate(async () => {
    const stored = await chrome.storage.local.get("pendingChains");
    return stored["pendingChains"] ?? [];
  });
  if ((Array.isArray(chains) && chains.length > 0) || attemptsLeft <= 1) return chains;
  await Bun.sleep(100);
  return readChains(attemptsLeft - 1);
}

test("captures a two-hop server redirect chain", async () => {
  const page = await context.newPage();
  const base = `http://localhost:${String(server.port)}`;
  await page.goto(`${base}/start`);

  const chains = await readChains(20);

  expect(chains).toMatchObject([
    {
      startUrl: `${base}/start`,
      finalUrl: `${base}/final`,
      hops: [
        { url: `${base}/start`, kind: "server" },
        { url: `${base}/middle?utm_source=x`, kind: "server" }
      ]
    }
  ]);
}, 30_000);
