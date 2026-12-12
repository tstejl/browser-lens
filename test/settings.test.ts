import { expect, test } from "bun:test";
import { DEFAULT_SETTINGS, parseSettings } from "../src/settings";

test("fills defaults for missing fields", () => {
  expect(parseSettings(undefined)).toEqual(DEFAULT_SETTINGS);
  expect(parseSettings({ keepList: "a.test" })).toEqual({
    ...DEFAULT_SETTINGS,
    keepList: "a.test"
  });
  expect(DEFAULT_SETTINGS.retentionEnabled).toBe(false);
});

test("falls back to defaults for malformed settings", () => {
  expect(parseSettings({ cascadeEnabled: "yes" })).toEqual(DEFAULT_SETTINGS);
});
