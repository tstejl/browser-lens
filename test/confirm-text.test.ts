import { expect, test } from "bun:test";
import { describe } from "bun:test";
import { en } from "../src/i18n/en";
import { confirmText, doneText } from "../src/history/confirm-text";

test("the title counts pages and redirects", () => {
  expect(confirmText(en, { pages: 5, hiddenHops: 3, kept: 0, keptWithTrackers: 0 }).title).toBe(
    "Delete 5 pages and 3 redirects?"
  );
  expect(confirmText(en, { pages: 2, hiddenHops: 1, kept: 0, keptWithTrackers: 0 }).title).toBe(
    "Delete 2 pages and 1 redirect?"
  );
  expect(confirmText(en, { pages: 1, hiddenHops: 0, kept: 0, keptWithTrackers: 0 }).title).toBe(
    "Delete 1 page?"
  );
});

test("kept pages get a line, and the last line always says it can't be undone", () => {
  expect(confirmText(en, { pages: 4, hiddenHops: 0, kept: 0, keptWithTrackers: 0 }).facts).toEqual([
    { kind: "final", text: "This can't be undone" }
  ]);
  expect(confirmText(en, { pages: 4, hiddenHops: 0, kept: 1, keptWithTrackers: 1 }).facts).toEqual([
    { kind: "kept", text: "Includes 1 kept, with trackers" },
    { kind: "final", text: "This can't be undone" }
  ]);
  expect(
    confirmText(en, { pages: 4, hiddenHops: 0, kept: 2, keptWithTrackers: 1 }).facts[0]
  ).toEqual({
    kind: "kept",
    text: "Includes 2 kept pages"
  });
});

describe("doneText", () => {
  test("names what went", () => {
    expect(doneText(en, { pages: 1, hiddenHops: 0 })).toEqual({ title: "1 page deleted" });
    expect(doneText(en, { pages: 5, hiddenHops: 3 })).toEqual({
      title: "5 pages deleted",
      detail: "and 3 redirects with them"
    });
    expect(doneText(en, { pages: 2, hiddenHops: 1 })).toEqual({
      title: "2 pages deleted",
      detail: "and 1 redirect with them"
    });
  });
});
