import { expect, test } from "bun:test";
import {
  DEFAULT_SETTINGS,
  loadKeepRules,
  loadSettings,
  parseSettings,
  saveSettings
} from "../src/settings";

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

test("saves, loads and parses keep rules through chrome.storage.local", async () => {
  const store = new Map<string, unknown>();
  const fake = {
    storage: {
      local: {
        get: (key: string) => Promise.resolve({ [key]: store.get(key) }),
        set: (items: Record<string, unknown>) => {
          for (const [key, value] of Object.entries(items)) store.set(key, value);
          return Promise.resolve();
        }
      }
    }
  };
  Object.assign(globalThis, { chrome: fake });
  try {
    expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
    await saveSettings({ ...DEFAULT_SETTINGS, keepList: "a.test\nre:(" });
    expect((await loadSettings()).keepList).toBe("a.test\nre:(");
    expect(await loadKeepRules()).toEqual([{ kind: "domain", domain: "a.test" }]);
  } finally {
    Reflect.deleteProperty(globalThis, "chrome");
  }
});
