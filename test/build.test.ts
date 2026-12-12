import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { buildExtension } from "../scripts/build-extension";

test("build output contains the manifest and the service worker it names", async () => {
  const output = await buildExtension();
  const manifest: unknown = JSON.parse(readFileSync(path.join(output, "manifest.json"), "utf8"));
  expect(manifest).toMatchObject({
    manifest_version: 3,
    background: { service_worker: "background.js" }
  });
  expect(manifest).toMatchObject({ options_ui: { page: "options/options.html" } });
  expect(existsSync(path.join(output, "background.js"))).toBe(true);
  expect(existsSync(path.join(output, "options", "options.html"))).toBe(true);
  expect(existsSync(path.join(output, "history", "history.html"))).toBe(true);
});
