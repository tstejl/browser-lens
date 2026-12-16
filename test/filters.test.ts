import { describe, expect, test } from "bun:test";
import {
  activeCount,
  ageCutoff,
  ANY_AGE,
  narrowedBy,
  applyFilters,
  noFilters,
  type Filters
} from "../src/history/filters";

const NOW = new Date(2026, 11, 15, 10, 30).getTime();

describe("ageCutoff", () => {
  test("no limit for any age", () => {
    expect(ageCutoff(ANY_AGE, NOW)).toBeNull();
  });
  test("counts calendar months back", () => {
    expect(ageCutoff({ kind: "months", months: 1 }, NOW)).toBe(
      new Date(2026, 10, 15, 10, 30).getTime()
    );
    expect(ageCutoff({ kind: "months", months: 6 }, NOW)).toBe(
      new Date(2026, 5, 15, 10, 30).getTime()
    );
  });
  test("clamps to the end of a shorter month", () => {
    const march31 = new Date(2026, 2, 31, 9).getTime();
    expect(ageCutoff({ kind: "months", months: 1 }, march31)).toBe(
      new Date(2026, 1, 28, 9).getTime()
    );
    const may31 = new Date(2026, 4, 31).getTime();
    expect(ageCutoff({ kind: "months", months: 3 }, may31)).toBe(new Date(2026, 1, 28).getTime());
  });
  test("crosses the year", () => {
    const feb = new Date(2027, 1, 10).getTime();
    expect(ageCutoff({ kind: "months", months: 3 }, feb)).toBe(new Date(2026, 10, 10).getTime());
  });
  test("a day means its local midnight; a malformed day means no limit", () => {
    expect(ageCutoff({ kind: "before", day: "2026-09-01" }, NOW)).toBe(
      new Date(2026, 8, 1).getTime()
    );
    expect(ageCutoff({ kind: "before", day: "" }, NOW)).toBeNull();
    expect(ageCutoff({ kind: "before", day: "2026-09" }, NOW)).toBeNull();
    expect(ageCutoff({ kind: "before", day: "x-y-z" }, NOW)).toBeNull();
  });
});

describe("activeCount", () => {
  test("counts types and age once each", () => {
    expect(activeCount(noFilters())).toBe(0);
    expect(activeCount({ types: new Set(["a", "b"]), age: ANY_AGE })).toBe(1);
    expect(activeCount({ types: new Set<string>(), age: { kind: "months", months: 3 } })).toBe(1);
    expect(activeCount({ types: new Set(["a"]), age: { kind: "before", day: "2026-01-01" } })).toBe(
      2
    );
  });
});

describe("applyFilters", () => {
  type Item = { id: string; types: string[]; time: number };
  const day = 86_400_000;
  const items: Item[] = [
    { id: "new-hop", types: ["hop"], time: NOW - day },
    { id: "old-hop", types: ["hop"], time: NOW - 200 * day },
    { id: "old-tracker", types: ["tracker", "hop"], time: NOW - 100 * day },
    { id: "old-plain", types: ["plain"], time: NOW - 120 * day }
  ];
  const run = (filters: Filters<string>): string[] =>
    applyFilters(
      items,
      filters,
      (item) => new Set(item.types),
      (item) => item.time,
      NOW
    ).map((item) => item.id);

  test("no filters keeps everything", () => {
    expect(run(noFilters())).toEqual(items.map((item) => item.id));
  });
  test("types are a union", () => {
    expect(run({ types: new Set(["tracker", "plain"]), age: ANY_AGE })).toEqual([
      "old-tracker",
      "old-plain"
    ]);
  });
  test("age keeps only items seen before the cutoff", () => {
    expect(run({ types: new Set<string>(), age: { kind: "months", months: 3 } })).toEqual([
      "old-hop",
      "old-tracker",
      "old-plain"
    ]);
    expect(run({ types: new Set(), age: { kind: "months", months: 6 } })).toEqual(["old-hop"]);
  });
  test("types and age combine", () => {
    expect(run({ types: new Set(["hop"]), age: { kind: "months", months: 3 } })).toEqual([
      "old-hop",
      "old-tracker"
    ]);
  });
  test("an item exactly at the cutoff is not older", () => {
    const cutoff = ageCutoff({ kind: "months", months: 1 }, NOW) ?? 0;
    const edge = [{ id: "edge", types: ["hop"], time: cutoff }];
    expect(
      applyFilters(
        edge,
        { types: new Set<string>(), age: { kind: "months", months: 1 } },
        () => new Set(["hop"]),
        (item) => item.time,
        NOW
      )
    ).toEqual([]);
  });
});

describe("narrowedBy", () => {
  test("names what narrows the list, both when both are on", () => {
    expect(narrowedBy(true, true)).toBe("Matching search and filters");
    expect(narrowedBy(true, false)).toBe("Matching search");
    expect(narrowedBy(false, true)).toBe("Matching filters");
    expect(narrowedBy(false, false)).toBeNull();
  });
});
