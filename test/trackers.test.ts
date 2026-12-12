import { describe, expect, test } from "bun:test";
import { bulkSelectable, keepStatus } from "../src/history/bulk";
import type { HistoryEntry } from "../src/history/query";
import { trackerParams } from "../src/history/trackers";
import { parseKeepList } from "../src/keep-list";
import { groupByHour } from "../src/history/timeline";
import { EMPTY_SELECTION, selectItems } from "../src/history/selection";

describe("trackerParams", () => {
  test.each([
    ["https://a.test/?utm_source=x&utm_medium=y&id=3", ["utm_source", "utm_medium"]],
    ["https://www.youtube.com/watch?v=abc&pp=ygUE", ["pp"]],
    ["https://www.amazon.com/dp/B0ABC/ref=sr_1_3?keywords=bottle", ["/ref="]],
    ["https://www.amazon.com/s?k=x&pd_rd_w=1&pf_rd_p=2", ["pd_rd_w", "pf_rd_p"]],
    ["https://a.test/page?fbclid=1&FBCLID=2", ["fbclid", "FBCLID"]],
    ["https://a.test/search?q=reference", []],
    ["not a url", []]
  ])("%s", (url, expected) => {
    expect(trackerParams(url)).toEqual(expected);
  });
});

const entry = (url: string, time = 0): HistoryEntry => ({
  url,
  title: "",
  lastVisitTime: time,
  visitCount: 1,
  typedCount: 0
});

const at = (hour: number, minute: number): number => new Date(2026, 11, 12, hour, minute).getTime();

describe("bulk selection", () => {
  const { rules } = parseKeepList("github.com\nhttps://www.youtube.com/watch");

  test("classifies keep status", () => {
    expect(keepStatus("https://github.com/tstejl", rules)).toBe("clean-kept");
    expect(keepStatus("https://github.com/?utm_source=x", rules)).toBe("tracked-kept");
    expect(keepStatus("https://other.test/", rules)).toBe("not-kept");
  });

  test("selects everything except clean keep-list entries", () => {
    const urls = [
      "https://github.com/tstejl",
      "https://www.youtube.com/watch?v=1&pp=abc",
      "https://www.youtube.com/watch?v=2",
      "https://luna.amazon.com/"
    ];
    expect(
      bulkSelectable(
        urls.map((url) => entry(url)),
        rules
      )
    ).toEqual(["https://www.youtube.com/watch?v=1&pp=abc", "https://luna.amazon.com/"]);
  });

  test("selectItems adds without removing", () => {
    const first = selectItems(EMPTY_SELECTION, ["a", "b"]);
    expect([...selectItems(first, ["b", "c"]).selected].toSorted()).toEqual(["a", "b", "c"]);
  });

  test("groupByHour splits a day by local hour, keeping order", () => {
    const groups = groupByHour([
      entry("a", at(22, 5)),
      entry("b", at(22, 1)),
      entry("c", at(8, 30))
    ]);
    expect(groups.map((group) => [group.hour, group.entries.map((e) => e.url)])).toEqual([
      [22, ["a", "b"]],
      [8, ["c"]]
    ]);
  });
});
