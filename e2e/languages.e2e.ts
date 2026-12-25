import type { Page } from "@playwright/test";
import { afterAll, beforeAll, expect, test } from "bun:test";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildExtension } from "../scripts/build-extension";
import { CATALOGS } from "../src/i18n/catalogs";
import { LANGUAGES, type Language } from "../src/i18n/language";
import { launchExtension, type Extension } from "./support/browser";
import { inTurn } from "./support/in-turn";
import { VIEWS } from "./support/screens";
import { seedProfile } from "./support/seed";

// Every view in every language, on weeks of synthetic history: nothing is left in English, and
// longer words neither push the page sideways nor spill out of their buttons.

let server: ReturnType<typeof Bun.serve>;
let folder: string;
let historyCopy: string;
let browser: Extension;
let page: Page;

beforeAll(async () => {
  const extension = await buildExtension();
  folder = mkdtempSync(path.join(os.tmpdir(), "browser-lens-languages-"));
  const profile = path.join(folder, "profile");
  server = await seedProfile({ profile, extension });
  // Not named "History", which would read as an untranslated word in the view.
  historyCopy = path.join(folder, "history-copy");
  copyFileSync(path.join(profile, "Default", "History"), historyCopy);
  browser = await launchExtension({ profile, extension });
  page = await browser.context.newPage();
}, 120_000);

afterAll(async () => {
  await browser.context.close();
  await server.stop();
  rmSync(folder, { recursive: true, force: true });
});

const historyPage = (hash: string): string =>
  `chrome-extension://${browser.id}/history/history.html${hash}`;

/** Every plain message of a catalog; messages with numbers in them are functions, left out. */
function plainTexts(node: unknown): string[] {
  if (typeof node === "string") return [node];
  if (typeof node !== "object" || node === null) return [];
  return Object.values(node).flatMap(plainTexts);
}

/** English messages that read differently in `language`: seeing one means a view missed it. */
function englishOnly(language: Language): string[] {
  const own = new Set(plainTexts(CATALOGS[language]));
  return plainTexts(CATALOGS.en).filter((text) => !own.has(text));
}

/** Problems in the open view: English text, controls whose text spills out, sideways scroll. */
function problemsIn(target: Page, english: readonly string[]): Promise<string[]> {
  return target.evaluate((list) => {
    const words = new Set(list);
    const found: string[] = [];
    for (const element of document.querySelectorAll("body *")) {
      // Page titles come from history, in whatever language the page was.
      if (element.closest("a[href]") !== null) continue;
      const own = [...element.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent?.trim() ?? "");
      const spoken = ["title", "aria-label", "placeholder"].map(
        (name) => element.getAttribute(name) ?? ""
      );
      for (const text of [...own, ...spoken]) if (words.has(text)) found.push(`English: ${text}`);
      if (
        element.matches("button, label, select") &&
        element.clientWidth > 0 &&
        element.scrollWidth > element.clientWidth + 1
      ) {
        found.push(`Too wide: ${element.textContent}`);
      }
    }
    const root = document.documentElement;
    if (root.scrollWidth > root.clientWidth) found.push("The page scrolls sideways");
    return found;
  }, english);
}

for (const language of LANGUAGES) {
  test(`${language}: every view is translated and fits`, async () => {
    await browser.worker.evaluate(
      (value) => chrome.storage.local.set({ settings: { language: value } }),
      language
    );
    const english = englishOnly(language);
    const problems = await inTurn(VIEWS, async (view) => {
      await page.goto(historyPage(view.hash));
      await page.reload();
      await page.locator("main > div").first().waitFor();
      return (await problemsIn(page, english)).map((problem) => `${view.name}: ${problem}`);
    });
    expect(problems.flat()).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.lang)).toBe(language);
    expect(await page.title()).toBe(CATALOGS[language].pageTitle);

    // Hidden entries, with a file, the filters and the legend open.
    await page.goto(historyPage("#hidden"));
    await page.locator("#history-file").setInputFiles(historyCopy);
    await page.locator("#scan-summary").waitFor();
    await page.locator("#filter-toggle").click();
    await page.locator("#tag-legend").click();
    expect(await problemsIn(page, english)).toEqual([]);

    // The delete confirmation, with its two short buttons side by side.
    await page.goto(historyPage("#domains"));
    await page.locator("#domains li input").nth(0).click();
    await page.locator("#domains li input").nth(1).click();
    await page.locator("#delete").click();
    await page.locator("#delete-confirm").waitFor();
    expect(await problemsIn(page, english)).toEqual([]);

    // The keep list editor.
    await page.goto(historyPage("#keep-list"));
    await page.locator("#add-rule-open").click();
    await page.locator("#rule-exact").click();
    await page.locator("#rule-value").fill("nothing.example.test");
    await page.locator("#rule-preview").waitFor();
    expect(await problemsIn(page, english)).toEqual([]);
  }, 60_000);
}

test("choosing a language in Settings changes the page at once and lasts", async () => {
  await browser.worker.evaluate(() => chrome.storage.local.set({ settings: {} }));
  await page.goto(historyPage("#settings"));
  await page.reload();
  const heading = page.locator("main h1");
  await heading.getByText(CATALOGS.en.settings.title, { exact: true }).waitFor();
  await page.locator("#language").selectOption("ja");
  await heading.getByText(CATALOGS.ja.settings.title, { exact: true }).waitFor();
  await page.locator("#tab-history", { hasText: CATALOGS.ja.nav.history }).waitFor();
  await page.reload();
  await heading.getByText(CATALOGS.ja.settings.title, { exact: true }).waitFor();
}, 30_000);
