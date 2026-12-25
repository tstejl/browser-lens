import { mkdirSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";
import { inTurn } from "./in-turn";

/** Every view of the history page, by its address hash. The History view comes first. */
export const VIEWS: readonly { readonly name: string; readonly hash: string }[] = [
  { name: "history", hash: "#history" },
  { name: "history-search", hash: "#history?q=site%3Anews.example.org" },
  { name: "domains", hash: "#domains" },
  { name: "sessions", hash: "#sessions" },
  { name: "keep-list", hash: "#keep-list" },
  { name: "settings", hash: "#settings" }
];

const SCHEMES = ["light", "dark"] as const;
const WIDTHS = [1280, 800] as const;

export interface ViewProblem {
  readonly view: string;
  readonly problem: string;
}

/**
 * Screenshots the open view in every scheme and width as `<scheme>-<width>-<view>.png`.
 * Returns layout problems found on the way: the page scrolling sideways at the full width.
 */
async function shootView(page: Page, name: string, out: string): Promise<ViewProblem[]> {
  mkdirSync(out, { recursive: true });
  // Async lists (history search, Ledger lookups) render a moment after the page.
  await Bun.sleep(1500);
  const combinations = SCHEMES.flatMap((scheme) => WIDTHS.map((width) => ({ scheme, width })));
  const found = await inTurn(combinations, async ({ scheme, width }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => window.scrollTo(0, 0));
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    // Finishes color transitions started by the scheme switch; headless Chrome can leave them
    // frozen halfway, which shows buttons in neither scheme's colors.
    await page.screenshot({
      path: path.join(out, `${scheme}-${String(width)}-${name}.png`),
      animations: "disabled"
    });
    // Only the full width must never scroll sideways; narrower ones are for looking at.
    return width === WIDTHS[0] && overflow > 0
      ? [{ view: name, problem: `${scheme} scrolls ${String(overflow)}px sideways` }]
      : [];
  });
  return found.flat();
}

/** Screenshots every view, then Deep Scan with `historyFile` loaded. */
export async function shootAllViews(
  page: Page,
  extensionId: string,
  historyFile: string,
  out: string
): Promise<ViewProblem[]> {
  const base = `chrome-extension://${extensionId}/history/history.html`;
  const problems = (
    await inTurn(VIEWS, async (view) => {
      await page.goto(`${base}${view.hash}`);
      await page.locator("main").waitFor();
      return shootView(page, view.name, out);
    })
  ).flat();
  await page.goto(`${base}#hidden`);
  await page.locator("#history-file").setInputFiles(historyFile);
  await page.locator("#scan-summary").waitFor();
  problems.push(...(await shootView(page, "hidden", out)));
  return problems;
}
