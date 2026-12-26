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
 * Checks the shared top edge (`--bl-edge` in theme.css): the sidebar header, its logo and theme
 * switch, and the first thing drawn in the view all start there. A panel or bar lines up by its
 * top border; a title with no panel around it lines up by its middle with the sidebar header's.
 */
function edgeProblems(): string[] {
  const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  const edge =
    Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bl-edge")) *
    rem;
  const problems: string[] = [];
  const head = document.querySelector("#sidebar-head")?.getBoundingClientRect();
  if (head === undefined) return ["no #sidebar-head"];
  for (const selector of ["#sidebar-head", "#sidebar-head > span", "#theme-switch"]) {
    const top = document.querySelector(selector)?.getBoundingClientRect().top;
    if (top === undefined || Math.abs(top - edge) > 0.5)
      problems.push(`${selector} starts at ${String(top)}px, not the ${String(edge)}px edge`);
  }
  // The topmost thing drawn: a border, a fill or text. Absolutely placed popovers are not part
  // of the layout and are left out.
  const drawn = [...document.querySelectorAll("main *")]
    .filter((element) => {
      const style = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      if (box.height === 0 || style.visibility === "hidden") return false;
      const bordered =
        style.borderTopStyle !== "none" && Number.parseFloat(style.borderTopWidth) > 0;
      const filled = style.backgroundColor !== "rgba(0, 0, 0, 0)";
      const text = [...element.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").trim() !== ""
      );
      return (bordered || filled || text) && style.position !== "absolute";
    })
    .toSorted((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0];
  if (drawn === undefined) return [...problems, "nothing drawn in main"];
  const box = drawn.getBoundingClientRect();
  const boxed = getComputedStyle(drawn).borderTopStyle !== "none";
  const name = `${drawn.tagName.toLowerCase()}.${(drawn.getAttribute("class") ?? "").split(" ")[0] ?? ""}`;
  if (boxed && Math.abs(box.top - edge) > 0.5)
    problems.push(`${name} starts at ${String(box.top)}px, not the ${String(edge)}px edge`);
  // Written out rather than as a helper: this function runs in the page, without this module.
  const middle = box.top + box.height / 2;
  const headMiddle = head.top + head.height / 2;
  if (!boxed && Math.abs(middle - headMiddle) > 0.5)
    problems.push(
      `${name} is centered at ${String(middle)}px, the sidebar header at ${String(headMiddle)}px`
    );
  return problems;
}

/**
 * Screenshots the open view in every scheme and width as `<scheme>-<width>-<view>.png`.
 * Returns layout problems found on the way: the page scrolling sideways at the full width, and
 * the view or the sidebar missing the shared top edge at any width.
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
    const misaligned = (await page.evaluate(edgeProblems)).map((problem) => ({
      view: name,
      problem: `${scheme} ${String(width)}px: ${problem}`
    }));
    // Finishes color transitions started by the scheme switch; headless Chrome can leave them
    // frozen halfway, which shows buttons in neither scheme's colors.
    await page.screenshot({
      path: path.join(out, `${scheme}-${String(width)}-${name}.png`),
      animations: "disabled"
    });
    // Only the full width must never scroll sideways; narrower ones are for looking at.
    const sideways =
      width === WIDTHS[0] && overflow > 0
        ? [{ view: name, problem: `${scheme} scrolls ${String(overflow)}px sideways` }]
        : [];
    return [...sideways, ...misaligned];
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
