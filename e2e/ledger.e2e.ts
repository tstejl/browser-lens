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
let extensionId: string;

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
  extensionId = new URL(worker.url()).host;
  // Let the freshly installed service worker finish registering its listeners.
  await Bun.sleep(1000);
}, 60_000);

afterAll(async () => {
  await context.close();
  await server.stop();
  rmSync(profile, { recursive: true, force: true });
});

async function storedChains(): Promise<unknown[]> {
  return worker.evaluate(
    () =>
      new Promise<unknown[]>((resolve, reject) => {
        const open = indexedDB.open("browser-lens");
        open.addEventListener("error", (event) => {
          if (open.error?.name === "AbortError") {
            event.preventDefault();
            resolve([]);
            return;
          }
          reject(open.error ?? new Error("indexedDB.open failed"));
        });
        // Don't create the database if the extension hasn't yet: that would race Dexie's
        // own schema upgrade and leave a database without a "chains" store.
        open.addEventListener("upgradeneeded", () => {
          open.transaction?.abort();
        });
        open.addEventListener("success", () => {
          if (!open.result.objectStoreNames.contains("chains")) {
            open.result.close();
            resolve([]);
            return;
          }
          const request = open.result.transaction("chains").objectStore("chains").getAll();
          request.addEventListener("success", () => {
            resolve(request.result);
            open.result.close();
          });
          request.addEventListener("error", () => {
            reject(request.error ?? new Error("getAll failed"));
          });
        });
      })
  );
}

async function waitFor<T>(
  read: () => Promise<T>,
  done: (value: T) => boolean,
  attemptsLeft = 30
): Promise<T> {
  const value = await read();
  if (done(value) || attemptsLeft <= 1) return value;
  await Bun.sleep(100);
  return waitFor(read, done, attemptsLeft - 1);
}

async function visitCount(url: string): Promise<number> {
  return worker.evaluate(
    async (target) => (await chrome.history.getVisits({ url: target })).length,
    url
  );
}

const base = (): string => `http://localhost:${String(server.port)}`;

test("captures a two-hop server redirect chain", async () => {
  expect(await storedChains()).toEqual([]);
  const page = await context.newPage();
  await page.goto(`${base()}/start`);
  const chains = await waitFor(storedChains, (value) => value.length > 0);

  expect(chains).toMatchObject([
    {
      startUrl: `${base()}/start`,
      finalUrl: `${base()}/final`,
      hops: [
        { url: `${base()}/start`, kind: "server" },
        { url: `${base()}/middle?utm_source=x`, kind: "server" }
      ]
    }
  ]);
  await page.close();
}, 30_000);

test("deleting the final page also deletes its hidden hops", async () => {
  expect(await visitCount(`${base()}/start`)).toBeGreaterThan(0);
  expect(await visitCount(`${base()}/middle?utm_source=x`)).toBeGreaterThan(0);

  await worker.evaluate((url) => chrome.history.deleteUrl({ url }), `${base()}/final`);

  const remaining = await waitFor(
    async () =>
      (await visitCount(`${base()}/start`)) + (await visitCount(`${base()}/middle?utm_source=x`)),
    (count) => count === 0
  );
  expect(remaining).toBe(0);
  expect(await waitFor(storedChains, (value) => value.length === 0)).toEqual([]);
}, 30_000);

test("a keep list pattern protects matching hops", async () => {
  const options = await context.newPage();
  await options.goto(`chrome-extension://${extensionId}/history/history.html#keep-list`);
  await options.locator("#add-rule-open").click();
  await options.locator("#rule-pattern").click();
  await options.locator("#rule-value").fill("/middle");
  await options.locator("#add-rule-button").click();
  await options.locator("li.keep-rule", { hasText: "/middle" }).waitFor();

  const page = await context.newPage();
  await page.goto(`${base()}/start`);
  await waitFor(storedChains, (value) => value.length > 0);
  await worker.evaluate((url) => chrome.history.deleteUrl({ url }), `${base()}/final`);

  expect(
    await waitFor(
      () => visitCount(`${base()}/start`),
      (count) => count === 0
    )
  ).toBe(0);
  expect(await visitCount(`${base()}/middle?utm_source=x`)).toBeGreaterThan(0);

  // The browser's Options entry opens the settings view, which shows the cleanup log.
  await options.goto(`chrome-extension://${extensionId}/options/options.html`);
  await options.locator("#cleanup-log").waitFor();
  expect(await options.locator("#cleanup-log").innerText()).toContain("on the keep list");
}, 30_000);

test("the history page shows hidden hops and deletes a page with them", async () => {
  const page = await context.newPage();
  await page.goto(`${base()}/start`);
  await waitFor(storedChains, (value) => value.length > 0);

  const history = await context.newPage();
  await history.goto(`chrome-extension://${extensionId}/history/history.html`);
  const row = history
    .locator("li.entry")
    .filter({ has: history.locator(`a[href="${base()}/final"]`) });
  await row.locator("button.hops").click();
  expect(await row.locator("ul.hop-list").innerText()).toContain(`${base()}/start`);

  await row.locator("input[type=checkbox]").check();
  // One entry deletes at once; only two or more ask first.
  await history.locator("#delete").click();

  expect(
    await waitFor(
      () => visitCount(`${base()}/start`),
      (count) => count === 0
    )
  ).toBe(0);
  expect(await visitCount(`${base()}/final`)).toBe(0);
}, 30_000);

test("Deep Scan lists hidden URLs from the History file and deletes them", async () => {
  const page = await context.newPage();
  await page.goto(`${base()}/start`);
  // /middle is on the keep list set by the options test, so use the first hop.
  const hop = `${base()}/start`;
  // Chromium commits history to disk about every 10 seconds.
  await Bun.sleep(12_000);

  const history = await context.newPage();
  await history.goto(`chrome-extension://${extensionId}/history/history.html`);
  await history.locator("#tab-hidden").click();
  await history.locator("#history-file").setInputFiles(path.join(profile, "Default", "History"));
  await history.locator("#scan-summary").waitFor();

  const row = history.locator("#deep-scan li.entry", { hasText: hop.replace("http://", "") });
  expect(await row.locator(".tags").innerText()).toContain("Redirect");
  await row.locator("input[type=checkbox]").click();
  // Deleting just one goes at once; the row disappears.
  await history.locator("#delete").click();
  await row.waitFor({ state: "detached" });
  expect(await visitCount(hop)).toBe(0);
}, 45_000);

test("A day checkbox picks everything except clean keep-list pages, and confirms in a popover", async () => {
  // The keep list from the options test is "re:/middle".
  const page = await context.newPage();
  await page.goto(`${base()}/middle-clean`);
  await page.goto(`${base()}/middle-tracked?utm_source=x`);
  await page.goto(`${base()}/news?fbclid=1`);

  const history = await context.newPage();
  await history.goto(`chrome-extension://${extensionId}/history/history.html`);
  // The day checkbox selects the day, skipping the clean kept page, which is marked Kept.
  await history.locator(".select-day input").first().check();
  const clean = history
    .locator("li.entry")
    .filter({ has: history.locator(`a[href="${base()}/middle-clean"]`) });
  await clean.locator(".kept-mark").waitFor();
  expect(await clean.locator("input[type=checkbox]").isChecked()).toBe(false);
  // Everything it could pick is selected, so the day shows no count chip.
  const day = history.locator("section[data-day]").first();
  const dayChip = day.locator(":scope > div .selected-chip");
  expect(await dayChip.count()).toBe(0);
  // Clearing one row leaves part of the day selected: the chip shows how many are.
  const news = history
    .locator("li.entry")
    .filter({ has: history.locator(`a[href^="${base()}/news"]`) })
    .locator("input[type=checkbox]");
  await news.uncheck();
  await dayChip.waitFor();
  const selectedRows = await day.locator("li.entry input[type=checkbox]:checked").count();
  expect(await dayChip.locator("span[aria-hidden]").innerText()).toBe(String(selectedRows));
  await news.check();
  await dayChip.waitFor({ state: "detached" });
  await history.locator("#delete").click();
  // Delete opens a popover that asks first and names the kept page among the selection.
  const popover = history.locator("#delete-confirm");
  expect(await popover.locator("h2").innerText()).toMatch(/^Delete \d+ pages/);
  expect(await popover.innerText()).toMatch(/Includes \d+ kept, with trackers/);
  await history.keyboard.press("Escape");
  await popover.waitFor({ state: "detached" });
  await history.locator("#delete").click();
  await popover.locator("#confirm-delete").click();
  // A toast says it is done.
  expect(await history.locator("#toast").innerText()).toMatch(/\d+ pages? deleted/);

  expect(
    await waitFor(
      () => visitCount(`${base()}/news?fbclid=1`),
      (count) => count === 0
    )
  ).toBe(0);
  expect(await visitCount(`${base()}/middle-tracked?utm_source=x`)).toBe(0);
  expect(await visitCount(`${base()}/middle-clean`)).toBeGreaterThan(0);
}, 30_000);

test("pages visited after the list loaded wait behind a pill", async () => {
  const history = await context.newPage();
  await history.goto(`chrome-extension://${extensionId}/history/history.html`);
  await history.locator("#sticky-bar").waitFor();
  const fresh = `${base()}/visited-later`;
  expect(await history.locator(`a[href="${fresh}"]`).count()).toBe(0);

  const page = await context.newPage();
  await page.goto(fresh);
  // The list does not change on its own; the pill offers the new page.
  const pill = history.locator("#new-pages", { hasText: "1 new page" });
  await pill.waitFor();
  expect(await history.locator(`a[href="${fresh}"]`).count()).toBe(0);
  await pill.click();
  await history.locator(`a[href="${fresh}"]`).first().waitFor();
  await pill.waitFor({ state: "detached" });
}, 30_000);

test("the Sites tab deletes a whole site with its redirects", async () => {
  const page = await context.newPage();
  await page.goto(`${base()}/start`);
  await waitFor(storedChains, (value) => value.length > 0);

  const history = await context.newPage();
  await history.goto(`chrome-extension://${extensionId}/history/history.html`);
  await history.locator("#tab-domains").click();
  const row = history.locator("#domains li.group-row", { hasText: "localhost" });
  await row.locator("input[type=checkbox]").check();
  await history.locator("#delete").click();
  // Two or more pages ask first; the domain may hold a single page here.
  if ((await history.locator("#delete-confirm").count()) > 0) {
    await history.locator("#confirm-delete").click();
  }
  await row.waitFor({ state: "detached" });

  expect(
    await waitFor(
      () => visitCount(`${base()}/final`),
      (count) => count === 0
    )
  ).toBe(0);
  // The hop goes in the cascade that runs after Chromium reports /final removed.
  expect(
    await waitFor(
      () => visitCount(`${base()}/start`),
      (count) => count === 0
    )
  ).toBe(0);
}, 30_000);

test("retention deletes old hops but keeps the page they led to", async () => {
  const page = await context.newPage();
  await page.goto(`${base()}/start`);
  await waitFor(storedChains, (value) => value.length > 0);
  expect(await visitCount(`${base()}/start`)).toBeGreaterThan(0);

  const options = await context.newPage();
  await options.goto(`chrome-extension://${extensionId}/options/options.html`);
  await options.locator("#retention-rules").fill("bad line");
  expect(await options.locator("#retention-errors").innerText()).toContain("Line 1");
  expect(await options.locator("#save").isDisabled()).toBe(true);

  // 0m: every recorded hop is already past its retention.
  await options.locator("#retention-rules").fill("* 0m");
  await options.locator("#retention-enabled").check();
  await options.locator("#run-retention").click();
  await options.locator("#status").getByText("Cleanup finished").waitFor();

  expect(
    await waitFor(
      () => visitCount(`${base()}/start`),
      (count) => count === 0
    )
  ).toBe(0);
  expect(await visitCount(`${base()}/final`)).toBeGreaterThan(0);
  // The keep list from the earlier test still protects /middle.
  expect(await visitCount(`${base()}/middle?utm_source=x`)).toBeGreaterThan(0);

  await options.reload();
  expect(await options.locator("#cleanup-log").innerText()).toContain("Automatic cleanup");
  // The log shows the latest three cleanups; the toggle shows the rest and hides them again.
  const entries = options.locator("#cleanup-log > li");
  const toggle = options.locator("#cleanup-log-toggle");
  expect(await entries.count()).toBe(3);
  expect(await toggle.innerText()).toMatch(/^Show all \d+$/);
  await toggle.click();
  expect(await entries.count()).toBeGreaterThan(3);
  expect(await toggle.innerText()).toBe("Show fewer");
  await toggle.click();
  expect(await entries.count()).toBe(3);
}, 30_000);

test("the Sessions tab deletes a whole session with its hidden hops", async () => {
  const page = await context.newPage();
  await page.goto(`${base()}/start`);
  await waitFor(storedChains, (value) => value.length > 0);

  const history = await context.newPage();
  await history.goto(`chrome-extension://${extensionId}/history/history.html`);
  await history.locator("#tab-sessions").click();
  const row = history.locator("#sessions li.group-row", { hasText: "localhost" });
  expect(await row.count()).toBe(1);
  await row.locator("input[type=checkbox]").check();
  await history.locator("#delete").click();
  // Two or more pages ask first; a session of one page goes at once.
  if ((await history.locator("#delete-confirm").count()) > 0) {
    await history.locator("#confirm-delete").click();
  }
  await row.waitFor({ state: "detached" });

  expect(
    await waitFor(
      () => visitCount(`${base()}/final`),
      (count) => count === 0
    )
  ).toBe(0);
  expect(
    await waitFor(
      () => visitCount(`${base()}/start`),
      (count) => count === 0
    )
  ).toBe(0);
}, 30_000);

test("Sites shows a site's pages in place, and Back returns from History", async () => {
  const page = await context.newPage();
  await page.goto(`${base()}/final`);

  const history = await context.newPage();
  await history.goto(`chrome-extension://${extensionId}/history/history.html#domains`);
  const row = history.locator("#domains li.group-row", { hasText: "localhost" });
  await row.locator("button.show-group").click();
  await row.locator(".group-pages").getByText("/final").waitFor();

  await row.locator("button.show-all").click();
  expect(await history.locator("#search").inputValue()).toBe("site:localhost");
  expect(new URL(history.url()).hash).toBe("#history?q=site%3Alocalhost");

  await history.goBack();
  await history.locator("#domains").waitFor();
  expect(await history.locator("#tab-domains").getAttribute("aria-current")).toBe("page");
}, 30_000);

test("a row's Same site action searches its site", async () => {
  const page = await context.newPage();
  await page.goto(`${base()}/final`);

  const history = await context.newPage();
  await history.goto(`chrome-extension://${extensionId}/history/history.html`);
  const row = history
    .locator("li.entry")
    .filter({ has: history.locator(`a[href="${base()}/final"]`) });
  await row.hover();
  await row.locator("button.same-site").click();
  expect(await history.locator("#search").inputValue()).toBe("site:localhost");

  await history.goBack();
  // With the search empty again, the search row closes.
  await history.locator('#search-open[aria-expanded="false"]').waitFor();
}, 30_000);

test("the switch by the logo flips the theme, and density changes row height", async () => {
  const page = await context.newPage();
  await page.goto(`${base()}/final`);

  const history = await context.newPage();
  await history.emulateMedia({ colorScheme: "light" });
  await history.goto(`chrome-extension://${extensionId}/history/history.html`);
  const theme = (): Promise<string | undefined> =>
    history.evaluate(() => document.documentElement.dataset["theme"]);
  const toggle = history.locator("#theme-switch");
  expect(await toggle.getAttribute("aria-label")).toBe("Switch to dark mode");
  await toggle.click();
  await history.locator('#theme-switch[aria-label="Switch to light mode"]').waitFor();
  expect(await theme()).toBe("dark");
  await toggle.click();
  await history.locator('#theme-switch[aria-label="Switch to dark mode"]').waitFor();
  expect(await theme()).toBe("light");

  const row = history.locator("li.entry").first();
  const normal = (await row.boundingBox())?.height ?? 0;
  await history.locator("#tab-settings").click();
  await history.locator("#density-compact").click();
  await history.locator('#density-compact[aria-checked="true"]').waitFor();
  await history.locator("#tab-history").click();
  const compact = (await history.locator("li.entry").first().boundingBox())?.height ?? 0;
  expect(compact).toBeLessThan(normal);

  // Back to the defaults for the tests that follow.
  await history.locator("#tab-settings").click();
  await history.locator("#density-normal").click();
  await history.locator("#theme-system").click();
  await history.locator('#theme-system[aria-checked="true"]').waitFor();
}, 30_000);

test("the action bar can sit at the bottom and float as glass, and a scheme menu fronts address rules", async () => {
  const page = await context.newPage();
  await page.goto(`${base()}/final`);

  const history = await context.newPage();
  await history.setViewportSize({ width: 1280, height: 800 });
  await history.goto(`chrome-extension://${extensionId}/history/history.html#settings`);
  await history.locator("#bar-position-bottom").click();
  await history.locator('#bar-position-bottom[aria-checked="true"]').waitFor();
  await history.locator("#tab-history").click();
  await history.locator("li.entry").first().waitFor();
  const bar = await history.locator("#sticky-bar").boundingBox();
  expect((bar?.y ?? 0) + (bar?.height ?? 0)).toBeGreaterThan(760);

  // Floating: no backdrop around the bar, and the layer under the card's content is liquid glass
  // (the SVG filter, then a blur). Reduce transparency makes it solid again.
  const look = async (): Promise<{ backdrop: string; card: string; filter: string }> =>
    await history.evaluate(() => {
      const card = document.querySelector<HTMLElement>(".bar-card");
      const around = document.querySelector("#sticky-bar");
      return {
        backdrop: around === null ? "" : getComputedStyle(around).backgroundImage,
        card: card === null ? "" : getComputedStyle(card, "::before").backgroundColor,
        filter: card === null ? "" : getComputedStyle(card, "::before").backdropFilter
      };
    });
  expect((await look()).filter).toBe("none");
  await history.locator("#tab-settings").click();
  await history.locator("#bar-style-floating").click();
  await history.locator('#bar-style-floating[aria-checked="true"]').waitFor();
  await history.locator("#tab-history").click();
  await history.locator("li.entry").first().waitFor();
  await history.waitForFunction(() => {
    const card = document.querySelector(".bar-card");
    return card !== null && getComputedStyle(card, "::before").backdropFilter.startsWith("url(");
  });
  expect((await look()).filter).toMatch(/^url\("?#liquid-glass-\d+"?\) blur/u);
  const floating = await look();
  expect(floating.backdrop).toBe("none");
  expect(floating.card).toMatch(/^rgba\(/u);
  const floatingBar = await history.locator("#sticky-bar").boundingBox();
  expect(floatingBar?.y).toBeCloseTo(bar?.y ?? 0, 0);

  await history.locator("#tab-settings").click();
  await history.locator("#reduce-transparency").check();
  await history.locator("#tab-history").click();
  await history.locator("li.entry").first().waitFor();
  expect((await look()).filter).toBe("none");
  expect((await look()).card).toMatch(/^rgb\(/u);

  await history.locator("#tab-settings").click();
  await history.locator("#reduce-transparency").uncheck();
  await history.locator("#bar-style-fixed").click();
  await history.locator('#bar-style-fixed[aria-checked="true"]').waitFor();
  await history.locator("#bar-position-top").click();
  await history.locator('#bar-position-top[aria-checked="true"]').waitFor();

  // Exact and Starts with take a full address; the scheme sits in a menu before the field.
  await history.locator("#tab-keep-list").click();
  await history.locator("#add-rule-open").click();
  await history.locator("#rule-exact").click();
  expect(await history.locator("#rule-scheme").inputValue()).toBe("https://");
  await history.locator("#rule-value").fill("http://example.com/a");
  expect(await history.locator("#rule-scheme").inputValue()).toBe("http://");
  expect(await history.locator("#rule-value").inputValue()).toBe("example.com/a");
}, 30_000);

test("the bar's handle moves it to either end and switches it between fixed and floating", async () => {
  const page = await context.newPage();
  await page.goto(`${base()}/final`);
  const history = await context.newPage();
  await history.setViewportSize({ width: 1280, height: 800 });
  await history.goto(`chrome-extension://${extensionId}/history/history.html#history`);
  await history.locator("li.entry").first().waitFor();
  const layout = async (): Promise<string> =>
    await history.evaluate(() => {
      const { barPosition, barStyle } = document.documentElement.dataset;
      return `${barPosition ?? ""} ${barStyle ?? ""}`;
    });
  expect(await layout()).toBe("top fixed");

  // Dragged past the middle of the window, the bar lands at the bottom; both ends are outlined
  // while it moves.
  const handle = history.locator("#bar-handle");
  const box = await handle.boundingBox();
  const x = (box?.x ?? 0) + 8;
  await history.mouse.move(x, (box?.y ?? 0) + 8);
  await history.mouse.down();
  await history.mouse.move(x, 300, { steps: 4 });
  expect(await history.locator(".bar-drop").count()).toBe(2);
  await history.mouse.move(x, 700, { steps: 4 });
  await history.locator('.bar-drop[data-end="bottom"].border-accent').waitFor();
  await history.mouse.up();
  await history.waitForFunction(() => document.documentElement.dataset["barPosition"] === "bottom");
  expect(await history.locator(".bar-drop").count()).toBe(0);
  const bar = await history.locator("#sticky-bar").boundingBox();
  expect((bar?.y ?? 0) + (bar?.height ?? 0)).toBeGreaterThan(760);

  // A double-click switches the style; Settings shows the same choice.
  await handle.dblclick();
  await history.waitForFunction(() => document.documentElement.dataset["barStyle"] === "floating");
  await history.locator("#tab-settings").click();
  await history.locator('#bar-position-bottom[aria-checked="true"]').waitFor();
  await history.locator('#bar-style-floating[aria-checked="true"]').waitFor();

  // From the keyboard: the up arrow moves it back, Enter switches the style back.
  await history.locator("#tab-history").click();
  await handle.focus();
  await history.keyboard.press("ArrowUp");
  await history.waitForFunction(() => document.documentElement.dataset["barPosition"] === "top");
  await history.keyboard.press("Enter");
  await history.waitForFunction(() => document.documentElement.dataset["barStyle"] === "fixed");
  expect(await layout()).toBe("top fixed");
}, 30_000);

test("search and filters stay open on outside clicks, and selecting leaves the chart alone", async () => {
  const page = await context.newPage();
  await page.goto(`${base()}/final`);
  const history = await context.newPage();
  await history.setViewportSize({ width: 1280, height: 800 });
  await history.goto(`chrome-extension://${extensionId}/history/history.html`);
  await history.locator("li.entry").first().waitFor();

  // Selecting changes nothing in the bar but Delete: the hour chart keeps its size.
  const chart = history.locator("#hour-strip");
  const before = await chart.boundingBox();
  await history.locator("li.entry input[type=checkbox]").first().check();
  await history.locator("#delete:enabled").waitFor();
  expect(await chart.boundingBox()).toEqual(before);
  await history.locator("#clear-selection").click();

  // Neither row closes when a click lands outside it.
  await history.locator("#search-open").click();
  await history.locator("#search").waitFor();
  await history.locator("#filter-toggle").click();
  await history.locator("#filter-row").waitFor();
  await history.mouse.click(5, 600);
  await history.waitForTimeout(400);
  expect(await history.locator('#search-open[aria-expanded="true"]').count()).toBe(1);
  expect(await history.locator('#filter-toggle[aria-expanded="true"]').count()).toBe(1);

  // Search and filters narrow the list together.
  await history.locator("#search").fill("final");
  await history.locator("#match-label", { hasText: "Matching search" }).waitFor();
  await history.locator("#filter-row button", { hasText: "Normal" }).click();
  await history.locator("#match-label", { hasText: "Matching search and filters" }).waitFor();
}, 30_000);

test("a keep list rule can be edited, type included, and removed", async () => {
  const page = await context.newPage();
  await page.goto(`${base()}/final`);

  const keep = await context.newPage();
  await keep.goto(`chrome-extension://${extensionId}/history/history.html#keep-list`);
  await keep.locator("#add-rule-open").click();
  await keep.locator("#rule-starts-with").click();
  await keep.locator("#rule-value").fill(`${base()}/fin`);
  await keep.locator("#add-rule-button").click();
  const rule = keep.locator("li.keep-rule", { hasText: `${base()}/fin` });
  await rule.waitFor();

  await rule.locator("button.edit-rule").click();
  // The add panel is still shrinking shut, so look inside the list for the edit form.
  const form = keep.locator("#keep-rules");
  await form.locator("#rule-exact").click();
  await form.locator("#rule-value").fill(`${base()}/final`);
  await form.locator("#rule-preview", { hasText: "Keeps 1 page" }).waitFor();
  await form.locator("#save-rule-button").click();
  const edited = keep.locator("li.keep-rule", { hasText: `${base()}/final` });
  await edited.waitFor();
  expect(await edited.innerText()).toContain("Exact");
  expect(await keep.locator("li.keep-rule", { hasText: "Starts with" }).count()).toBe(0);

  await keep.locator("#filter-exact").click();
  expect(await keep.locator("li.keep-rule").count()).toBe(1);
  await edited.locator("button.remove-rule").click();
  // Removing asks first.
  await keep.locator(".confirm-popover button.confirm").click();
  await keep.getByText("No rules of this type").waitFor();
}, 30_000);
