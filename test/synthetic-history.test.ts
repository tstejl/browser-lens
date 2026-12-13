import { describe, expect, test } from "bun:test";
import { visitRows, toChromeTime } from "../e2e/support/history-rows";
import { liveChains, syntheticHistory } from "../e2e/support/synthetic-history";
import { collectHiddenEntries, type VisitRow } from "../src/deep-scan/hidden-entries";
import { chromeTimeToMs, isVisibleTransition } from "../src/deep-scan/visibility";

// The e2e fixtures write these rows into a real History file. If their transition bits
// disagreed with how Browser Lens reads them, the visual checks would test the wrong thing.

const NOW = new Date(2026, 11, 13, 21, 30).getTime();
const history = syntheticHistory({ now: NOW });
const rows = visitRows(history);

const daysAgo = (count: number): string => new Date(2026, 11, 13 - count).toDateString();

function asVisitRows(): VisitRow[] {
  const ids = new Map<string, number>();
  return rows.map((row) => {
    const urlId = ids.get(row.url) ?? ids.size + 1;
    ids.set(row.url, urlId);
    return {
      visitId: row.index,
      urlId,
      url: row.url,
      title: row.title,
      typedCount: 0,
      visitTime: row.visitTime,
      transition: row.transition,
      fromVisit: row.fromIndex
    };
  });
}

describe("synthetic history", () => {
  test("is the same on every run and never in the future", () => {
    expect(syntheticHistory({ now: NOW })).toEqual(history);
    expect(Math.max(...history.map((item) => item.time))).toBeLessThan(NOW);
    expect(history.map((item) => item.time)).toEqual(
      history.map((item) => item.time).toSorted((a, b) => a - b)
    );
  });

  test("has an empty day and a day with one page", () => {
    const perDay = new Map<string, number>();
    for (const item of history) {
      const day = new Date(item.time).toDateString();
      perDay.set(day, (perDay.get(day) ?? 0) + 1);
    }
    expect(perDay.has(daysAgo(3))).toBe(false);
    expect(perDay.get(daysAgo(5))).toBe(1);
    expect(perDay.size).toBe(20);
  });

  test("hops and embedded pages are hidden, final pages visible", () => {
    const hidden = new Set(
      history.flatMap((item) => [...item.hops, ...item.embedded.map((e) => e.url)])
    );
    const visible = new Set(history.map((item) => item.page.url));
    for (const row of rows) {
      if (isVisibleTransition(row.transition)) expect(visible.has(row.url)).toBe(true);
      else expect(hidden.has(row.url)).toBe(true);
    }
    const entries = collectHiddenEntries(asVisitRows());
    expect(new Set(entries.map((entry) => entry.url))).toEqual(hidden);
  });

  test("Deep Scan follows each hop to the page its chain ended on", () => {
    const entries = collectHiddenEntries(asVisitRows());
    const deep = entries.find((entry) => entry.url === "https://hop1.redirect.test/next?step=1");
    expect(deep?.ledTo).toEqual(["https://deep.redirect.test/landing"]);
    expect(deep?.reasons).toEqual(["redirect hop"]);
    const frame = entries.find((entry) => entry.url.startsWith("https://ads.example.test/frame"));
    expect(frame?.reasons).toEqual(["embedded page"]);
  });

  test("visit times round-trip through Chromium's clock", () => {
    expect(chromeTimeToMs(toChromeTime(NOW))).toBe(NOW);
    expect(chromeTimeToMs(rows.at(-1)?.visitTime ?? 0)).toBeLessThan(NOW);
  });

  test("live chains are plain http, with client and server redirects", () => {
    const chains = liveChains();
    for (const chain of chains) {
      for (const url of [...chain.hops, chain.page.url])
        expect(url.startsWith("http://")).toBe(true);
    }
    expect(new Set(chains.map((chain) => chain.redirect))).toEqual(new Set(["server", "client"]));
  });
});
