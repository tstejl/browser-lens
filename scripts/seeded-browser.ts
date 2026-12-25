import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { launchExtension, type Extension } from "../e2e/support/browser";
import { shootAllViews } from "../e2e/support/screens";
import { seedProfile } from "../e2e/support/seed";
import { buildExtension } from "./build-extension";

/**
 * Builds the extension and fills a fresh profile with synthetic history (see
 * e2e/support/seed.ts). Then, with --shots <folder>, screenshots every view in light and
 * dark at two widths, in the language given with --language (such as ja); with --headed, opens a visible browser on the profile to click around
 * in. AGENTS.md, "Looking at the UI", explains when to use which.
 */

const ROOT = path.resolve(import.meta.dir, "..");

/** Sets the UI language as the Settings view would; an unknown one falls back to "system". */
async function setLanguage(browser: Extension, language: string): Promise<void> {
  await browser.worker.evaluate(
    (value) => chrome.storage.local.set({ settings: { language: value } }),
    language
  );
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      profile: { type: "string", default: path.join(ROOT, "dist", "seeded-profile") },
      shots: { type: "string" },
      language: { type: "string", default: "system" },
      headed: { type: "boolean", default: false },
      days: { type: "string", default: "21" }
    }
  });
  const profile = path.resolve(values.profile);
  const extension = await buildExtension();
  rmSync(profile, { recursive: true, force: true });
  mkdirSync(profile, { recursive: true });
  const server = await seedProfile({ profile, extension, days: Number(values.days) });
  // Deep Scan reads a copy of the History file, as a user would pick it.
  const historyCopy = `${profile}-History`;
  copyFileSync(path.join(profile, "Default", "History"), historyCopy);
  console.log(`Seeded profile: ${profile}\nHistory file for Deep Scan: ${historyCopy}`);
  const hosts = server.port === undefined ? {} : { hostsToPort: server.port };

  try {
    if (values.shots !== undefined) {
      const out = path.resolve(values.shots);
      const browser = await launchExtension({ profile, extension, ...hosts });
      try {
        await setLanguage(browser, values.language);
        const problems = await shootAllViews(
          await browser.context.newPage(),
          browser.id,
          historyCopy,
          out
        );
        for (const { view, problem } of problems) console.log(`Layout: ${view} ${problem}`);
      } finally {
        await browser.context.close();
      }
      console.log(`Screenshots in ${out}`);
    }
    if (values.headed) {
      const browser = await launchExtension({ profile, extension, headless: false, ...hosts });
      await setLanguage(browser, values.language);
      const page = await browser.context.newPage();
      await page.goto(`chrome-extension://${browser.id}/history/history.html`);
      console.log("Close the browser window to finish.");
      await new Promise<void>((resolve) => browser.context.once("close", () => resolve()));
    }
  } finally {
    await server.stop();
  }
}

if (import.meta.main) {
  try {
    await main();
  } catch (error: unknown) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
