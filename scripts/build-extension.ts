import { cpSync } from "node:fs";
import path from "node:path";
import { build } from "vite";

const ROOT = path.resolve(import.meta.dir, "..");
export const OUTPUT_ROOT = path.join(ROOT, "dist", "extension");
export const RELEASE_ROOT = path.join(ROOT, "dist", "release");

/**
 * Builds the extension. A debug build (the default, used by tests and `bun run build`) has the
 * debug panel in Settings; a release build (`--release`, into dist/release) leaves out
 * everything behind `BL_DEBUG`.
 */
export async function buildExtension(options: { release?: boolean } = {}): Promise<string> {
  const release = options.release === true;
  const out = release ? RELEASE_ROOT : OUTPUT_ROOT;
  await build({
    configFile: path.join(ROOT, "vite.config.ts"),
    logLevel: "warn",
    define: { BL_DEBUG: release ? "false" : "true" },
    build: { outDir: out, emptyOutDir: true }
  });
  cpSync(path.join(ROOT, "manifest.json"), path.join(out, "manifest.json"));
  // What the browser itself shows (its extensions page, the toolbar button) in each language.
  cpSync(path.join(ROOT, "src", "i18n", "_locales"), path.join(out, "_locales"), {
    recursive: true
  });
  return out;
}

if (import.meta.main) {
  try {
    console.log(`Built ${await buildExtension({ release: process.argv.includes("--release") })}`);
  } catch (error: unknown) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
