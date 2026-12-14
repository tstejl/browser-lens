import { expect, test } from "bun:test";
import { parseDuration } from "../src/ui/motion";

test("parseDuration reads milliseconds and seconds", () => {
  expect(parseDuration("180ms")).toBe(180);
  expect(parseDuration(".18s")).toBeCloseTo(180);
  expect(parseDuration("0s")).toBe(0);
  expect(parseDuration("0ms")).toBe(0);
  expect(parseDuration("")).toBe(0);
  expect(parseDuration("-1s")).toBe(0);
  expect(parseDuration("120")).toBe(120);
});
