import { chromium, type BrowserContext } from "@playwright/test";
import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildExtension } from "../scripts/build-extension";

// The debug panel: a playground in debug builds, left out of release builds.

let context: BrowserContext;
let profile: string;
let extensionId: string;

beforeAll(async () => {
  const extension = await buildExtension();
  profile = mkdtempSync(path.join(os.tmpdir(), "browser-lens-debug-"));
  const executablePath = process.env["CHROME_PATH"];
  context = await chromium.launchPersistentContext(profile, {
    headless: true,
    ...(executablePath === undefined ? { channel: "chromium" } : { executablePath }),
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`]
  });
  context.setDefaultTimeout(15_000);
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
  extensionId = new URL(worker.url()).host;
}, 60_000);

afterAll(async () => {
  await context.close();
  rmSync(profile, { recursive: true, force: true });
});

test("the debug panel tunes the glass live, survives a reload and resets", async () => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/history/history.html#settings`);
  const glass = async (): Promise<string> =>
    await page.evaluate(() => document.documentElement.style.getPropertyValue("--bl-glass-blur"));

  expect(await page.locator("#debug-panel").count()).toBe(0);
  await page.locator("#debug-open").check();
  await page.locator("#debug-panel").waitFor();
  await page.locator("#glass-blur").fill("30");
  expect(await glass()).toBe("30px");

  // It stays open on another view and after a reload, with the value kept.
  await page.locator("#tab-history").click();
  await page.locator("#debug-panel").waitFor();
  await page.reload();
  await page.locator("#debug-panel").waitFor();
  expect(await glass()).toBe("30px");
  expect(await page.locator("#glass-blur").inputValue()).toBe("30");

  await page.locator("#glass-preset-thick").click();
  expect(await glass()).toBe("24px");
  await page.locator("#glass-reset").click();
  expect(await glass()).toBe("");
  await page.locator("#debug-close").click();
  await page.locator("#debug-panel").waitFor({ state: "detached" });
  await page.reload();
  await page.locator("#tab-history").waitFor();
  expect(await page.locator("#debug-panel").count()).toBe(0);
}, 30_000);

test("a release build leaves the debug panel out", async () => {
  const release = await buildExtension({ release: true });
  const scripts = readdirSync(release, { recursive: true, encoding: "utf8" }).filter((file) =>
    file.endsWith(".js")
  );
  expect(scripts.length).toBeGreaterThan(0);
  const code = scripts.map((file) => readFileSync(path.join(release, file), "utf8")).join("\n");
  expect(code).not.toContain("debug-panel");
  expect(code).not.toContain("browser-lens-debug");
  // The debug build does have it, so the check above is not vacuous.
  const debug = await buildExtension();
  const debugCode = readdirSync(debug, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".js"))
    .map((file) => readFileSync(path.join(debug, file), "utf8"))
    .join("\n");
  expect(debugCode).toContain("debug-panel");
}, 120_000);
