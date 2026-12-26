import { expect, test } from "bun:test";
import {
  changeBarLayout,
  otherStyle,
  provideBarLayout,
  shownLayout,
  snapPosition
} from "../src/ui/bar-layout";

test("a dropped bar goes to the nearer end of the window", () => {
  expect(snapPosition(10, 800)).toBe("top");
  expect(snapPosition(399, 800)).toBe("top");
  expect(snapPosition(400, 800)).toBe("bottom");
  expect(snapPosition(790, 800)).toBe("bottom");
});

test("the style toggles between fixed and floating", () => {
  expect(otherStyle("fixed")).toBe("floating");
  expect(otherStyle("floating")).toBe("fixed");
});

test("the shown layout falls back to top and fixed", () => {
  expect(shownLayout({})).toEqual({ barPosition: "top", barStyle: "fixed" });
  expect(shownLayout({ barPosition: "bottom", barStyle: "floating" })).toEqual({
    barPosition: "bottom",
    barStyle: "floating"
  });
  expect(shownLayout({ barPosition: "left", barStyle: "glass" })).toEqual({
    barPosition: "top",
    barStyle: "fixed"
  });
});

test("a change reaches the store the app provided", () => {
  changeBarLayout({ barStyle: "floating" });
  const changes: unknown[] = [];
  provideBarLayout((change) => changes.push(change));
  changeBarLayout({ barPosition: "bottom" });
  expect(changes).toEqual([{ barPosition: "bottom" }]);
});
