import { cpSync } from "node:fs";
import path from "node:path";
import { build } from "vite";

const ROOT = path.resolve(import.meta.dir, "..");
export const OUTPUT_ROOT = path.join(ROOT, "dist", "extension");

export async function buildExtension(): Promise<string> {
  await build({ configFile: path.join(ROOT, "vite.config.ts"), logLevel: "warn" });
  cpSync(path.join(ROOT, "manifest.json"), path.join(OUTPUT_ROOT, "manifest.json"));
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
