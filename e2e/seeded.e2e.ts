import type { Page } from "@playwright/test";
import { afterAll, beforeAll, expect, test } from "bun:test";
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildExtension } from "../scripts/build-extension";
import { launchExtension, type Extension } from "./support/browser";
import { inTurn, waitUntil } from "./support/in-turn";
import { shootAllViews } from "./support/screens";
import { seedProfile } from "./support/seed";

// Regression tests on weeks of synthetic history: redirect chains the Ledger watched live,
// plus backdated history written into the History file, which only Deep Scan can see.

const SIGN_IN_HOP =
  "https://accounts.example.test/o/oauth2/v2/auth?client_id=123456789012-abcdefghijklmnop.apps.example.test&redirect_uri=https%3A%2F%2Fapp.example.test%2Fcallback&response_type=code&scope=openid%20email%20profile&state=eyJhbGciOiJIUzI1NiJ9.eyJyZXR1cm4iOiIvIn0";

let server: ReturnType<typeof Bun.serve>;
let folder: string;
let profile: string;
let historyCopy: string;
let browser: Extension;
let page: Page;
const errors: string[] = [];

beforeAll(async () => {
  const extension = await buildExtension();
  folder = mkdtempSync(path.join(os.tmpdir(), "browser-lens-seeded-"));
  profile = path.join(folder, "profile");
  server = await seedProfile({ profile, extension });
  historyCopy = path.join(folder, "History");
  copyFileSync(path.join(profile, "Default", "History"), historyCopy);
  browser = await launchExtension({
    profile,
    extension,
    ...(server.port === undefined ? {} : { hostsToPort: server.port })
  });
  page = await browser.context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
}, 120_000);

afterAll(async () => {
  await browser.context.close();
  await server.stop();
  rmSync(folder, { recursive: true, force: true });
});

const historyPage = (hash = ""): string =>
  `chrome-extension://${browser.id}/history/history.html${hash}`;

const visits = async (url: string): Promise<number> =>
  browser.worker.evaluate(
    async (target) => (await chrome.history.getVisits({ url: target })).length,
    url
  );

test("History shows live chains with their hops, and backdated days", async () => {
  await page.goto(historyPage());
  const deep = page.locator("li.entry", { hasText: "Twelve redirects later" }).first();
  expect(await deep.locator(".hops").textContent()).toContain("12 redirects");
  // A visit just after midnight is today; one just before is yesterday.
  // A visit just after midnight is today; one just before is yesterday. Days are sections
  // of one feed, newest first.
  const days = page.locator("section[data-day]");
  const early = 'li.entry a[href="https://early.example.test/"]';
  const late = 'li.entry a[href="https://late.example.test/"]';
  await days.nth(0).locator(early).waitFor();
  await days.nth(1).locator(late).waitFor();
  expect(await days.nth(0).locator(late).count()).toBe(0);
  expect(await days.nth(1).locator(early).count()).toBe(0);
}, 30_000);

test("search finds CJK titles and flags tracker parameters", async () => {
  await page.goto(historyPage("#history?q=site%3Ajp.example.test"));
  await page.locator("li.entry", { hasText: "速報ニュース" }).first().waitFor();
  await page.goto(historyPage("#history?q=site%3Ablog.example.org"));
  const tracked = page.locator("li.entry", { hasText: "Weekly digest" }).first();
  await tracked.locator(".text-tracker").first().waitFor();
}, 30_000);

test("Deep Scan finds backdated hops and deletes one without touching its page", async () => {
  await page.goto(historyPage("#hidden"));
  await page.locator("#history-file").setInputFiles(historyCopy);
  await page.locator("#scan-summary").waitFor();
  // Only the backdated https hop; the live chain left an http one.
  await page.locator("#search-open").click();
  await page.locator("#search").fill("re:^https://accounts\\.example\\.test/");
  const hop = page.locator("li.entry", { hasText: "/o/oauth2/v2/auth" });
  expect(await hop.textContent()).toContain("Led to");
  expect(await hop.textContent()).toContain("app.example.test/dashboard");
  // The embedded sign-in frame is found as an embedded page, not a redirect hop.
  await page.locator("li.entry", { hasText: "Embedded" }).first().waitFor();

  const before = await visits("https://app.example.test/dashboard");
  expect(before).toBeGreaterThan(0);
  expect(await visits(SIGN_IN_HOP)).toBeGreaterThan(0);
  await hop.locator("input[type=checkbox]").click();
  await page.locator("#delete").click();
  const confirm = page.locator("#confirm-delete");
  if (await confirm.isVisible()) await confirm.click();
  // Deletion finishes after the click returns.
  await waitUntil(async () => (await visits(SIGN_IN_HOP)) === 0);
  expect(await visits(SIGN_IN_HOP)).toBe(0);
  expect(await visits("https://app.example.test/dashboard")).toBe(before);
}, 30_000);

test("the filter row narrows History by type, and closing it clears the filter", async () => {
  await page.goto(historyPage("#history"));
  await page.locator("#pick-day").waitFor();
  await page.locator("#filter-toggle").click();
  await page.locator("#filter-type-hops").click();
  await page.locator("#match-count").waitFor();
  const rows = page.locator("li.entry");
  // Every row left has hidden hops, and the matches can be selected as a whole.
  expect(await rows.count()).toBeGreaterThan(0);
  expect(await page.locator("li.entry:not(:has(button.hops))").count()).toBe(0);
  await page.locator("#select-matches").waitFor();
  await page.locator("#filter-toggle").click();
  await page.locator("#pick-day").waitFor();
  expect(await page.locator("#select-matches").count()).toBe(0);
  expect(await page.locator("#filter-toggle").textContent()).toBe("Filter");
}, 30_000);

test("dragging a file over Hidden entries opens a drop zone, and a drop loads it", async () => {
  await page.goto(historyPage("#hidden"));
  await page.locator("#history-file").waitFor({ state: "attached" });
  const bytes = readFileSync(historyCopy).toString("base64");
  const transfer = await page.evaluateHandle((data) => {
    const raw = Uint8Array.from(atob(data), (char) => char.codePointAt(0) ?? 0);
    const dt = new DataTransfer();
    dt.items.add(new File([raw], "History"));
    return dt;
  }, bytes);
  await page.dispatchEvent("main", "dragenter", { dataTransfer: transfer });
  await page.locator("#drop-zone").waitFor();
  // Dropped well away from the Choose file button.
  await page.dispatchEvent("main", "drop", { dataTransfer: transfer });
  await page.locator("#scan-summary").waitFor();
  await page.locator("#drop-zone").waitFor({ state: "detached" });
}, 30_000);

test("every view's info panel opens on hover, focus and click, and Escape closes it", async () => {
  await page.goto(historyPage("#keep-list"));
  const button = page.locator("#page-info");
  const panel = page.locator("#page-info-panel");
  expect(await page.locator("#page-header h1").innerText()).toBe("Keep list");
  // Hover opens it and leaving closes it.
  await button.hover();
  await panel.waitFor();
  expect(await panel.locator("li").count()).toBe(4);
  await page.mouse.move(1000, 600);
  await panel.waitFor({ state: "detached" });
  // A click pins it open after the pointer leaves; Escape closes it.
  await button.click();
  await page.mouse.move(1000, 600);
  await panel.waitFor();
  expect(await button.getAttribute("aria-expanded")).toBe("true");
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "detached" });
  // Each view but Settings has a header with an info button; keyboard focus opens its panel.
  await inTurn(
    [
      ["#history", "History"],
      ["#domains", "Sites"],
      ["#sessions", "Sessions"],
      ["#hidden", "Hidden entries"]
    ] as const,
    async ([hash, title]) => {
      await page.goto(historyPage(hash));
      await page.locator("#page-header h1").filter({ hasText: title }).waitFor();
      await button.blur();
      await button.focus();
      await panel.waitFor();
      expect(await panel.locator("li").count()).toBeGreaterThan(1);
    }
  );
  await page.goto(historyPage("#settings"));
  await page.locator("#page-header h1").filter({ hasText: "Settings" }).waitFor();
  expect(await page.locator("#page-info").count()).toBe(0);
}, 60_000);

test("dark mode thins light text on dark, but not dark text on a light fill", async () => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(historyPage("#settings"));
  const weight = async (selector: string): Promise<string> =>
    page.locator(selector).evaluate((element) => getComputedStyle(element).fontWeight);
  // The Density segments: Normal is selected (light fill), Compact is not.
  expect(await weight("#density-normal")).toBe("400");
  expect(await weight("#density-compact")).toBe("370");
  await page.emulateMedia({ colorScheme: "light" });
  expect(await weight("#density-normal")).toBe("400");
  expect(await weight("#density-compact")).toBe("400");
}, 30_000);

test("no view scrolls sideways or logs an error, in light and dark", async () => {
  const problems = await shootAllViews(
    page,
    browser.id,
    historyCopy,
    // Screenshots are a side effect of the layout check here and are thrown away with the
    // profile; `bun run seeded --shots` makes the ones a person looks at.
    path.join(folder, "shots")
  );
  expect(problems).toEqual([]);
  expect(errors).toEqual([]);
}, 120_000);
