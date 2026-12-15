import { expect, test } from "bun:test";
import { describe } from "bun:test";
import { confirmText, doneText } from "../src/history/confirm-text";

test("the title counts pages and hidden hops", () => {
  expect(confirmText({ pages: 5, hiddenHops: 3, kept: 0, keptWithTrackers: 0 }).title).toBe(
    "Delete 5 pages and 3 hidden hops?"
  );
  expect(confirmText({ pages: 2, hiddenHops: 1, kept: 0, keptWithTrackers: 0 }).title).toBe(
    "Delete 2 pages and 1 hidden hop?"
  );
  expect(confirmText({ pages: 1, hiddenHops: 0, kept: 0, keptWithTrackers: 0 }).title).toBe(
    "Delete 1 page?"
  );
});

test("kept pages get a line, and the last line always says it can't be undone", () => {
  expect(confirmText({ pages: 4, hiddenHops: 0, kept: 0, keptWithTrackers: 0 }).facts).toEqual([
    { kind: "final", text: "This can't be undone" }
  ]);
  expect(confirmText({ pages: 4, hiddenHops: 0, kept: 1, keptWithTrackers: 1 }).facts).toEqual([
    { kind: "kept", text: "1 is a kept page with trackers" },
    { kind: "final", text: "This can't be undone" }
  ]);
  expect(confirmText({ pages: 4, hiddenHops: 0, kept: 2, keptWithTrackers: 1 }).facts[0]).toEqual({
    kind: "kept",
    text: "2 are kept pages"
  });
});

describe("doneText", () => {
  test("names what went", () => {
    expect(doneText({ pages: 1, hiddenHops: 0 })).toEqual({ title: "1 page deleted" });
    expect(doneText({ pages: 5, hiddenHops: 3 })).toEqual({
      title: "5 pages deleted",
      detail: "and 3 hidden hops with them"
    });
    expect(doneText({ pages: 2, hiddenHops: 1 }, { one: "site", many: "sites" })).toEqual({
      title: "2 sites deleted",
      detail: "and 1 hidden hop with them"
    });
  });
});
