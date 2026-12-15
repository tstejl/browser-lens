import { describe, expect, test } from "bun:test";
import { parseKeepList } from "../src/keep-list";
import {
  dayKey,
  hourCounts,
  keyToDate,
  nextDay,
  previousDay,
  relativeDay,
  chartLayout,
  monthGrid,
  hourWindowStart
} from "../src/history/days";
import { kindCounts, kindsOf, pickByKinds } from "../src/history/kinds";
import type { HistoryEntry } from "../src/history/query";
import { shortUrl } from "../src/history/short-url";

const at = (url: string, date: Date): HistoryEntry => ({
  url,
  title: "",
  lastVisitTime: date.getTime(),
  visitCount: 1,
  typedCount: 0
});

describe("days", () => {
  const entries = [
    at("a", new Date(2026, 11, 12, 1, 30)),
    at("b", new Date(2026, 11, 12, 14, 5)),
    at("c", new Date(2026, 11, 9, 23, 59)),
    at("d", new Date(2026, 11, 12, 14, 50))
  ];

  test("keys are local dates and round-trip", () => {
    expect(dayKey(new Date(2026, 0, 5, 0, 0).getTime())).toBe("2026-01-05");
    expect(dayKey(keyToDate("2026-03-31").getTime())).toBe("2026-03-31");
  });

  test("previous and next skip empty days", () => {
    const days = ["2026-12-12", "2026-12-09", "2026-12-01"];
    expect(previousDay(days, "2026-12-12")).toBe("2026-12-09");
    expect(previousDay(days, "2026-12-10")).toBe("2026-12-09");
    expect(previousDay(days, "2026-12-01")).toBeNull();
    expect(nextDay(days, "2026-12-01")).toBe("2026-12-09");
    expect(nextDay(days, "2026-12-10")).toBe("2026-12-12");
    expect(nextDay(days, "2026-12-12")).toBeNull();
  });

  test("counts pages per hour", () => {
    const counts = hourCounts(entries.filter((e) => e.url !== "c"));
    expect(counts).toHaveLength(24);
    expect(counts[14]).toBe(2);
    expect(counts[1]).toBe(1);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(3);
  });

  test("names today and yesterday, across a month boundary", () => {
    expect(relativeDay("2026-12-01", "2026-12-01")).toBe("today");
    expect(relativeDay("2026-11-30", "2026-12-01")).toBe("yesterday");
    expect(relativeDay("2026-11-29", "2026-12-01")).toBeNull();
  });
});

describe("kinds", () => {
  const hops = new Map([["https://shop.example/item", 2]]);
  const hopCount = (url: string): number => hops.get(url) ?? 0;
  const entries = [
    at("https://shop.example/item", new Date()),
    at("https://news.example/a?utm_source=x", new Date()),
    at("https://docs.example/page", new Date()),
    at("https://kept.example/clean", new Date()),
    at("https://kept.example/tracked?utm_campaign=y", new Date())
  ];
  const rules = parseKeepList("kept.example").rules;

  test("every page has at least one kind", () => {
    expect([...kindsOf("https://docs.example/page", 0)]).toEqual(["ordinary"]);
    expect([...kindsOf("https://a.example/?utm_source=x", 3)].toSorted()).toEqual([
      "hops",
      "trackers"
    ]);
  });

  test("counts pages per kind", () => {
    expect(kindCounts(entries, hopCount)).toEqual({ ordinary: 2, hops: 1, trackers: 2 });
  });

  test("picks the selected kinds and skips clean kept pages", () => {
    const all = pickByKinds(entries, new Set(["ordinary", "hops", "trackers"]), hopCount, rules);
    expect(all.urls).toEqual([
      "https://shop.example/item",
      "https://news.example/a?utm_source=x",
      "https://docs.example/page",
      "https://kept.example/tracked?utm_campaign=y"
    ]);
    expect(all.skipped).toHaveLength(1);

    const trackers = pickByKinds(entries, new Set(["trackers"]), hopCount, rules);
    expect(trackers).toEqual({
      urls: ["https://news.example/a?utm_source=x", "https://kept.example/tracked?utm_campaign=y"],
      skipped: []
    });
    expect(pickByKinds(entries, new Set(), hopCount, rules)).toEqual({ urls: [], skipped: [] });
  });
});

describe("short URLs", () => {
  test("keeps the host whole and drops a bare slash", () => {
    expect(shortUrl("https://example.com/")).toEqual({ host: "example.com", rest: "" });
    expect(shortUrl("https://example.com:8080/a?b=1#c")).toEqual({
      host: "example.com:8080",
      rest: "/a?b=1#c"
    });
  });

  test("shortens long paths in the middle, keeping both ends", () => {
    const { rest } = shortUrl(`https://example.com/start/${"x".repeat(100)}/end.html`, 30);
    expect(rest).toHaveLength(30);
    expect(rest.startsWith("/start/")).toBe(true);
    expect(rest.endsWith("/end.html")).toBe(true);
    expect(rest).toContain("…");
  });

  test("falls back to the raw text for unparsable URLs", () => {
    expect(shortUrl("not a url")).toEqual({ host: "", rest: "not a url" });
  });
});

describe("hour chart window", () => {
  test("fits 4 to 24 hours with bars of 10 to 20 px", () => {
    expect(chartLayout(20)).toEqual({ hours: 0, barWidth: 8 });
    expect(chartLayout(41)).toEqual({ hours: 4, barWidth: 8 });
    expect(chartLayout(150)).toEqual({ hours: 13, barWidth: 8 });
    expect(chartLayout(400)).toEqual({ hours: 24, barWidth: 13 });
    expect(chartLayout(2000)).toEqual({ hours: 24, barWidth: 16 });
  });

  test("stays put while the hour in view is inside, else moves to it", () => {
    expect(hourWindowStart(6, 22, null)).toBe(23);
    expect(hourWindowStart(6, 19, 23)).toBe(23);
    expect(hourWindowStart(6, 18, 23)).toBe(23);
    expect(hourWindowStart(6, 17, 23)).toBe(18);
    expect(hourWindowStart(6, 1, null)).toBe(5);
    expect(hourWindowStart(6, 23, 5)).toBe(23);
    // A window that no longer fits (the chart grew) is recomputed.
    expect(hourWindowStart(12, 2, 5)).toBe(11);
  });
});

describe("monthGrid", () => {
  test("lays out December 2026 for Monday and Sunday weeks", () => {
    const monday = monthGrid(2026, 11, 1);
    // 1 December 2026 is a Tuesday.
    expect(monday.slice(0, 2).map((cell) => cell?.getDate() ?? null)).toEqual([null, 1]);
    expect(monday).toHaveLength(35);
    expect(monday.at(-1)).toBeNull();
    const sunday = monthGrid(2026, 11, 0);
    expect(sunday.slice(0, 3).map((cell) => cell?.getDate() ?? null)).toEqual([null, null, 1]);
    expect(sunday.filter((cell) => cell !== null)).toHaveLength(31);
    expect(sunday.length % 7).toBe(0);
  });
});
