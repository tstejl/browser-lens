import { afterEach, expect, test } from "bun:test";
import { durationMs, parseDuration } from "../src/ui/motion";

const globals = globalThis as Record<string, unknown>;
const saved = { document: globals["document"], getComputedStyle: globals["getComputedStyle"] };

afterEach(() => {
  globals["document"] = saved.document;
  globals["getComputedStyle"] = saved.getComputedStyle;
});

test("parseDuration reads milliseconds and seconds", () => {
  expect(parseDuration("180ms")).toBe(180);
  expect(parseDuration(".18s")).toBeCloseTo(180);
  expect(parseDuration("0s")).toBe(0);
  expect(parseDuration("0ms")).toBe(0);
  expect(parseDuration("")).toBe(0);
  expect(parseDuration("-1s")).toBe(0);
  expect(parseDuration("120")).toBe(120);
});

test("durationMs reads the token from the root element", () => {
  const root = {};
  const asked: string[] = [];
  globals["document"] = { documentElement: root };
  globals["getComputedStyle"] = (element: unknown) => {
    expect(element).toBe(root);
    return {
      getPropertyValue: (name: string) => {
        asked.push(name);
        return " .18s ";
      }
    };
  };
  expect(durationMs("base")).toBeCloseTo(180);
  expect(asked).toEqual(["--bl-duration-base"]);
});
