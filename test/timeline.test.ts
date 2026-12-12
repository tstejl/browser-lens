import { expect, test } from "bun:test";
import type { HistoryEntry } from "../src/history/query";
import { groupByDay } from "../src/history/timeline";

const at = (url: string, date: Date): HistoryEntry => ({
  url,
  title: "",
  lastVisitTime: date.getTime(),
  visitCount: 1,
  typedCount: 0
});

test("groups by local day, newest first", () => {
  const groups = groupByDay([
    at("a", new Date(2026, 11, 10, 9)),
    at("b", new Date(2026, 11, 12, 8)),
    at("c", new Date(2026, 11, 12, 22)),
    at("d", new Date(2026, 11, 10, 23, 59))
  ]);
  expect(groups.map((group) => group.key)).toEqual(["2026-12-12", "2026-12-10"]);
  expect(groups.map((group) => group.entries.map((entry) => entry.url))).toEqual([
    ["c", "b"],
    ["d", "a"]
  ]);
});

test("returns no groups for no entries", () => {
  expect(groupByDay([])).toEqual([]);
});
