import { cpSync } from "node:fs";
import path from "node:path";
import { build } from "vite";

const ROOT = path.resolve(import.meta.dir, "..");
export const OUTPUT_ROOT = path.join(ROOT, "dist", "extension");

export async function buildExtension(): Promise<string> {
  await build({ configFile: path.join(ROOT, "vite.config.ts"), logLevel: "warn" });
  cpSync(path.join(ROOT, "manifest.json"), path.join(OUTPUT_ROOT, "manifest.json"));
  // What the browser itself shows (its extensions page, the toolbar button) in each language.
  cpSync(path.join(ROOT, "src", "i18n", "_locales"), path.join(OUTPUT_ROOT, "_locales"), {
    recursive: true
  });
  return OUTPUT_ROOT;
}

if (import.meta.main) {
  try {
    console.log(`Built ${await buildExtension()}`);
  } catch (error: unknown) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
