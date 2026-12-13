import { expect, test } from "bun:test";
import { clickItem, EMPTY_SELECTION, toggleAll } from "../src/history/selection";

const ORDER = ["a", "b", "c", "d", "e"];
const sorted = (set: ReadonlySet<string>): string[] => [...set].toSorted();

test("a plain click toggles one item and sets the anchor", () => {
  const once = clickItem(ORDER, EMPTY_SELECTION, "b", false);
  expect(sorted(once.selected)).toEqual(["b"]);
  expect(once.anchor).toBe("b");
  expect(sorted(clickItem(ORDER, once, "b", false).selected)).toEqual([]);
});

test("shift-click selects the range from the anchor, in either direction", () => {
  const anchored = clickItem(ORDER, EMPTY_SELECTION, "b", false);
  expect(sorted(clickItem(ORDER, anchored, "d", true).selected)).toEqual(["b", "c", "d"]);
  const fromEnd = clickItem(ORDER, EMPTY_SELECTION, "e", false);
  expect(sorted(clickItem(ORDER, fromEnd, "c", true).selected)).toEqual(["c", "d", "e"]);
});

test("shift-click on a selected item clears the range", () => {
  let selection = clickItem(ORDER, EMPTY_SELECTION, "a", false);
  selection = clickItem(ORDER, selection, "e", true);
  selection = clickItem(ORDER, { ...selection, anchor: "b" }, "d", true);
  expect(sorted(selection.selected)).toEqual(["a", "e"]);
});

test("shift-click without an anchor acts like a plain click", () => {
  expect(sorted(clickItem(ORDER, EMPTY_SELECTION, "c", true).selected)).toEqual(["c"]);
});

test("toggleAll selects all given items, then clears them", () => {
  const some = clickItem(ORDER, EMPTY_SELECTION, "a", false);
  const all = toggleAll(some, ["b", "c"]);
  expect(sorted(all.selected)).toEqual(["a", "b", "c"]);
  expect(sorted(toggleAll(all, ["b", "c"]).selected)).toEqual(["a"]);
});

test("toggle-all selects everything when only some items are selected", () => {
  const start = { selected: new Set(["a"]), anchor: null };
  expect([...toggleAll(start, ["a", "b"]).selected].toSorted()).toEqual(["a", "b"]);
  expect([...toggleAll(toggleAll(start, ["a", "b"]), ["a", "b"]).selected]).toEqual([]);
});
