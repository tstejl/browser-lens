import { cpSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "..");
export const OUTPUT_ROOT = path.join(ROOT, "dist", "extension");

export async function buildExtension(): Promise<string> {
  rmSync(OUTPUT_ROOT, { recursive: true, force: true });
  mkdirSync(OUTPUT_ROOT, { recursive: true });

  const result = await Bun.build({
    entrypoints: [path.join(ROOT, "src", "background.ts")],
    outdir: OUTPUT_ROOT,
    target: "browser",
    format: "esm",
    naming: "[name].[ext]",
    minify: false,
    sourcemap: "linked"
  });

  if (!result.success) {
    for (const log of result.logs) {
      console.error(log);
    }
    throw new Error("Bun failed to build the extension.");
  }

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
