import { expect, test } from "bun:test";
import * as fc from "fast-check";
import type { HistoryEntry } from "../src/history/query";
import { describeSession, groupSessions, siteOf } from "../src/history/sessions";

const MIN = 60_000;

function entry(url: string, at: number, title = "", visitCount = 1): HistoryEntry {
  return { url, title, lastVisitTime: at, visitCount, typedCount: 0 };
}

test("splits a site's pages at gaps over 30 minutes and merges www", () => {
  const sessions = groupSessions([
    entry("https://www.amazon.com/a", 0),
    entry("https://amazon.com/b", 20 * MIN),
    entry("https://www.amazon.com/c", 45 * MIN),
    entry("https://amazon.com/d", 200 * MIN),
    entry("https://b.org/x", 10 * MIN)
  ]);
  expect(sessions.map((s) => [s.site, s.entries.length])).toEqual([
    ["amazon.com", 1],
    ["amazon.com", 3],
    ["b.org", 1]
  ]);
  expect(siteOf("https://luna.amazon.com/")).toBe("luna.amazon.com");
});

test("labels a session by its most visited page", () => {
  const [session] = groupSessions([
    entry("https://a.com/1", 0, "Cart", 1),
    entry("https://a.com/2", MIN, "Owala bottle", 5)
  ]);
  expect(session === undefined ? "" : describeSession(session)).toBe("a.com: Owala bottle");
});

test("every page lands in exactly one session of its own site", () => {
  const url = fc.constantFrom("https://a.com/1", "https://www.a.com/2", "https://b.org/", "x");
  fc.assert(
    fc.property(
      fc.uniqueArray(fc.record({ url, at: fc.integer({ min: 0, max: 600 * MIN }) }), {
        selector: (item) => item.url
      }),
      (items) => {
        const entries = items.map((item) => entry(item.url, item.at));
        const sessions = groupSessions(entries);
        const placed = sessions.flatMap((s) => s.entries.map((e) => e.url));
        expect(placed.toSorted()).toEqual(
          entries
            .filter((e) => siteOf(e.url) !== "")
            .map((e) => e.url)
            .toSorted()
        );
        for (const session of sessions) {
          for (const page of session.entries) expect(siteOf(page.url)).toBe(session.site);
        }
      }
    ),
    { numRuns: 300 }
  );
});
