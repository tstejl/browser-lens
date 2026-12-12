import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const SRC = join(import.meta.dir, "..", "src");
const ALLOWED = "deletion/delete-from-history.ts";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

test("only delete-from-history.ts removes anything from browser history", () => {
  // Matches chrome.history.deleteUrl / deleteRange / deleteAll, also via a destructured or
  // aliased `history` object and bracket access.
  const pattern = /\bhistory\s*(\.\s*|\[\s*["'`])delete\w*/;
  const offenders = sourceFiles(SRC)
    .map((path) => relative(SRC, path).replaceAll("\\", "/"))
    .filter((path) => path !== ALLOWED)
    .filter((path) => pattern.test(readFileSync(join(SRC, path), "utf8")));
  expect(offenders).toEqual([]);
});

test("the choke point itself never calls deleteAll or deleteRange", () => {
  const source = readFileSync(join(SRC, ALLOWED), "utf8");
  expect(source).not.toMatch(/deleteAll|deleteRange/);
});
