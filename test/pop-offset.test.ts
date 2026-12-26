import { expect, test } from "bun:test";
import { lengthPx, popOffset } from "../src/ui/pop-offset";

test("a panel sits one gap below a bar at the top, from the bar's edge", () => {
  // The panel's parent (the Delete button's wrapper) starts 12 px inside the bar.
  expect(popOffset({ top: 100, bottom: 160 }, { top: 112, bottom: 148 }, "top", 8)).toEqual({
    top: 56
  });
  // A taller parent (the date button) gets the same distance from the bar.
  expect(popOffset({ top: 100, bottom: 160 }, { top: 108, bottom: 152 }, "top", 8)).toEqual({
    top: 60
  });
});

test("a panel sits one gap above a bar at the bottom", () => {
  expect(popOffset({ top: 700, bottom: 760 }, { top: 712, bottom: 748 }, "bottom", 8)).toEqual({
    bottom: 56
  });
});

test("the gap reads in px or rem", () => {
  expect(lengthPx(" 0.5rem", 16)).toBe(8);
  expect(lengthPx("0.5rem", 15)).toBe(7.5);
  expect(lengthPx("12px", 16)).toBe(12);
  expect(lengthPx("", 16)).toBe(0);
});
