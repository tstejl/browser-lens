import { expect, test } from "bun:test";
import { hostOf, summarizeDomains } from "../src/history/domains";
import type { HistoryEntry } from "../src/history/query";

const entry = (url: string, lastVisitTime: number): HistoryEntry => ({
  url,
  title: "",
  lastVisitTime,
  visitCount: 1,
  typedCount: 0
});

test("summarizes pages per host with hidden hop counts", () => {
  const summary = summarizeDomains(
    [
      entry("https://github.com/a", 1),
      entry("https://github.com/b", 5),
      entry("https://luna.amazon.com/", 3),
      entry("not a url", 9)
    ],
    new Map([["github.com", 4]])
  );
  expect(summary).toEqual([
    { host: "github.com", pages: 2, lastVisit: 5, hiddenHops: 4 },
    { host: "luna.amazon.com", pages: 1, lastVisit: 3, hiddenHops: 0 }
  ]);
});

test("hostOf lowercases and tolerates bad URLs", () => {
  expect(hostOf("https://GitHub.com/x")).toBe("github.com");
  expect(hostOf("::")).toBe("");
});
