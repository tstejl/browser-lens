import { expect, test } from "bun:test";
import { existsSync } from "node:fs";
import path from "node:path";

// Pull requests embed screenshots from a commit on their branch, then delete them again
// (AGENTS.md, "Screenshots in pull requests"). This keeps them out of main.
test("no pull request screenshots are left in the tree", () => {
  expect(existsSync(path.join(import.meta.dir, "..", ".pr-screenshots"))).toBe(false);
});
