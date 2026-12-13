import { expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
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
  // The history page replaces chrome://history, so its own views never enter history.
  expect(manifest).toMatchObject({ chrome_url_overrides: { history: "history/history.html" } });
  expect(existsSync(path.join(output, "background.js"))).toBe(true);
  expect(existsSync(path.join(output, "options", "options.html"))).toBe(true);
  expect(existsSync(path.join(output, "history", "history.html"))).toBe(true);
});

test("the history page's stylesheet carries the design tokens and the bundled Inter font", async () => {
  const output = await buildExtension();
  const assets = path.join(output, "assets");
  for (const page of ["history"]) {
    const css = readdirSync(assets).find(
      (name) => name.startsWith(`${page}-`) && name.endsWith(".css")
    );
    expect(css).toBeDefined();
    const text = readFileSync(path.join(assets, css ?? ""), "utf8");
    expect(text).toContain("--bl-accent:");
    expect(text).toContain("Inter Variable");
  }
  expect(readdirSync(assets).some((name) => name.startsWith("inter-latin-wght"))).toBe(true);
});
