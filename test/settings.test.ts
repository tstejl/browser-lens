import { expect, test } from "bun:test";
import {
  DEFAULT_SETTINGS,
  loadKeepRules,
  loadSettings,
  parseSettings,
  saveSettings,
  updateSettings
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
    const updated = await updateSettings({ theme: "dark" });
    expect(updated).toEqual({ ...DEFAULT_SETTINGS, keepList: "a.test\nre:(", theme: "dark" });
    expect(await loadSettings()).toEqual(updated);
    // Two changes started together both land.
    await Promise.all([
      updateSettings({ retentionEnabled: true }),
      updateSettings({ theme: "light" })
    ]);
    expect(await loadSettings()).toMatchObject({ retentionEnabled: true, theme: "light" });
  } finally {
    Reflect.deleteProperty(globalThis, "chrome");
  }
});

test("an unknown language falls back to the browser's", () => {
  expect(parseSettings({ language: "xx", theme: "dark" })).toEqual({
    ...DEFAULT_SETTINGS,
    theme: "dark"
  });
  expect(parseSettings({ language: "zh-TW" }).language).toBe("zh-TW");
});

test("an unknown theme falls back to system without losing the other settings", () => {
  expect(parseSettings({ keepList: "a.test", theme: "sepia" })).toEqual({
    ...DEFAULT_SETTINGS,
    keepList: "a.test"
  });
  expect(parseSettings({ theme: "dark" }).theme).toBe("dark");
});

test("date and time settings fall back part by part", () => {
  expect(parseSettings({}).dateTime).toEqual({
    time: "system",
    date: "system",
    weekStart: "system"
  });
  expect(parseSettings({ dateTime: { time: "12", date: "xyz" } }).dateTime).toEqual({
    time: "12",
    date: "system",
    weekStart: "system"
  });
  expect(parseSettings({ keepList: "a.test", dateTime: "nonsense" })).toEqual({
    ...DEFAULT_SETTINGS,
    keepList: "a.test"
  });
});

test("bar position and dark text weight fall back on their own", () => {
  const parsed = parseSettings({ barPosition: "left", darkWeight: 3, density: "compact" });
  expect(parsed.barPosition).toBe("top");
  expect(parsed.darkWeight).toBe("lighter");
  expect(parsed.density).toBe("compact");
  expect(parseSettings({ barPosition: "bottom" }).barPosition).toBe("bottom");
});

test("bar style and reduced transparency fall back on their own", () => {
  const parsed = parseSettings({ barStyle: "glass", reduceTransparency: "yes" });
  expect(parsed.barStyle).toBe("fixed");
  expect(parsed.reduceTransparency).toBe(false);
  expect(parseSettings({ barStyle: "floating", reduceTransparency: true })).toEqual({
    ...DEFAULT_SETTINGS,
    barStyle: "floating",
    reduceTransparency: true
  });
});
