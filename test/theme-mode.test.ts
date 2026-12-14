import { expect, test } from "bun:test";
import { coverRadius, otherMode, shownMode } from "../src/theme-mode";

test("shownMode follows the system only when the setting says so", () => {
  expect(shownMode("system", true)).toBe("dark");
  expect(shownMode("system", false)).toBe("light");
  expect(shownMode("light", true)).toBe("light");
  expect(shownMode("dark", false)).toBe("dark");
});

test("otherMode flips the mode", () => {
  expect(otherMode("light")).toBe("dark");
  expect(otherMode("dark")).toBe("light");
});

test("coverRadius reaches the farthest corner", () => {
  expect(coverRadius(0, 0, 30, 40)).toBe(50);
  expect(coverRadius(30, 40, 30, 40)).toBe(50);
  expect(coverRadius(15, 20, 30, 40)).toBe(25);
});
