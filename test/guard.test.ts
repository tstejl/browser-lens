import { expect, test } from "bun:test";
import * as fc from "fast-check";
import { guardDeletion, type DeletionGuard, type DeletionKind } from "../src/deletion/guard";

const KINDS: readonly DeletionKind[] = ["user-selected", "deep-scan", "cascade-hop", "retention"];

function guardFor(kept: readonly string[], visible: readonly string[]): DeletionGuard {
  return {
    isKept: (url) => kept.includes(url),
    hasVisibleVisits: (url) => Promise.resolve(visible.includes(url))
  };
}

test("refuses strings that aren't URLs, with the reason", async () => {
  const results = await Promise.all(
    KINDS.map((kind) =>
      guardDeletion(
        ["", " https://a.com/", "https://a.com/ ", "a.com", "https://a.com/"],
        kind,
        guardFor([], [])
      )
    )
  );
  for (const result of results) {
    expect(result.allowed).toEqual(["https://a.com/"]);
    expect(result.refused).toEqual([
      { url: "", reason: "not-a-url" },
      { url: " https://a.com/", reason: "not-a-url" },
      { url: "https://a.com/ ", reason: "not-a-url" },
      { url: "a.com", reason: "not-a-url" }
    ]);
  }
});

test("each kind allows exactly what its rules allow, with the right reasons", async () => {
  const urls = ["https://kept.test/", "https://visible.test/", "https://free.test/"];
  const guard = guardFor(["https://kept.test/"], ["https://visible.test/"]);
  const results = await Promise.all(KINDS.map((kind) => guardDeletion(urls, kind, guard)));
  expect(results).toEqual([
    { allowed: urls, refused: [] },
    {
      allowed: ["https://visible.test/", "https://free.test/"],
      refused: [{ url: "https://kept.test/", reason: "keep-list" }]
    },
    {
      allowed: ["https://free.test/"],
      refused: [
        { url: "https://kept.test/", reason: "keep-list" },
        { url: "https://visible.test/", reason: "has-visible-visits" }
      ]
    },
    {
      allowed: ["https://free.test/"],
      refused: [
        { url: "https://kept.test/", reason: "keep-list" },
        { url: "https://visible.test/", reason: "has-visible-visits" }
      ]
    }
  ]);
});

test("allows exactly the URLs the rules allow (reference model)", async () => {
  const url = fc.constantFrom("https://a.com/", "https://b.org/x?y=1", "http://c.net/", "d", "");
  const urlSet = fc.uniqueArray(url);
  await fc.assert(
    fc.asyncProperty(
      fc.array(url),
      fc.constantFrom(...KINDS),
      urlSet,
      urlSet,
      async (urls, kind, kept, visible) => {
        const result = await guardDeletion(urls, kind, guardFor(kept, visible));
        const expected = [...new Set(urls)].filter(
          (target) =>
            target.startsWith("http") &&
            (kind === "user-selected" ||
              (!kept.includes(target) && (kind === "deep-scan" || !visible.includes(target))))
        );
        expect(result.allowed).toEqual(expected);
      }
    ),
    { numRuns: 500 }
  );
});
