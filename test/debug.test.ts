import { expect, test } from "bun:test";
import {
  GLASS_DEFAULT,
  GLASS_PRESETS,
  glassVars,
  lowestContrast,
  parseGlass
} from "../src/debug/glass";
import { applyDebug, loadDebug, parseDebug, saveDebug } from "../src/debug/store";

test("stored debug values are validated, with defaults for anything bad", () => {
  expect(parseDebug(null)).toEqual({ open: false, glass: GLASS_DEFAULT });
  expect(parseDebug("not json")).toEqual({ open: false, glass: GLASS_DEFAULT });
  expect(parseDebug("[1]")).toEqual({ open: false, glass: GLASS_DEFAULT });
  expect(parseDebug(JSON.stringify({ open: true }))).toEqual({ open: true, glass: GLASS_DEFAULT });
  const thick = GLASS_PRESETS.thick;
  expect(parseDebug(JSON.stringify({ open: "yes", glass: thick }))).toEqual({
    open: false,
    glass: thick
  });
  expect(parseGlass({ ...thick, blur: 500 })).toEqual(GLASS_DEFAULT);
});

test("debug values round-trip through storage", () => {
  const items = new Map<string, string>();
  const storage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value)
  };
  const state = { open: true, glass: GLASS_PRESETS.thin };
  saveDebug(storage, state);
  expect(loadDebug(storage)).toEqual(state);
});

test("glass values become the theme's custom properties", () => {
  const vars = glassVars({ ...GLASS_DEFAULT, fillLight: 70, fillDark: 50, blur: 10, gap: 12 });
  expect(vars["--bl-glass"]).toBe(
    "light-dark(color-mix(in srgb, var(--bl-glass-tint) 70%, transparent), color-mix(in srgb, var(--bl-glass-tint) 50%, transparent))"
  );
  expect(vars["--bl-glass-blur"]).toBe("10px");
  expect(vars["--bl-glass-saturate"]).toBe("1.8");
  expect(vars["--bl-pop-gap"]).toBe("12px");
  expect(glassVars({ ...GLASS_DEFAULT, shadow: 50 })["--bl-glass-shadow"]).toContain(
    "var(--bl-glass-shade) 4%"
  );
});

test("changed values override the theme, and the shipped ones take the overrides off", () => {
  const set = new Map<string, string>();
  const events: string[] = [];
  const root = {
    style: {
      setProperty: (name: string, value: string) => void set.set(name, value),
      removeProperty: (name: string) => (set.delete(name), "")
    }
  };
  const page = { dispatchEvent: (event: Event) => (events.push(event.type), true) };
  applyDebug(root, page, { open: true, glass: { ...GLASS_DEFAULT, bend: 30 } });
  expect(set.get("--bl-glass-bend")).toBe("30");
  expect(set.get("--bl-glass-blur")).toBe("12px");
  applyDebug(root, page, { open: true, glass: GLASS_DEFAULT });
  expect(set.size).toBe(0);
  expect(events).toEqual(["bl-glass-change", "bl-glass-change"]);
});

test("the lowest contrast falls as the glass thins over a dark surface", () => {
  const colors = {
    text: [[24, 25, 29] as const],
    surfaces: [[255, 255, 255] as const, [40, 40, 40] as const]
  };
  const thick = lowestContrast({ ...GLASS_DEFAULT, fillLight: 90 }, "light", colors);
  const thin = lowestContrast({ ...GLASS_DEFAULT, fillLight: 20 }, "light", colors);
  expect(thick).toBeGreaterThan(thin);
  expect(thin).toBeGreaterThan(1);
  const dark = lowestContrast(GLASS_DEFAULT, "dark", {
    text: [[214, 216, 220] as const],
    surfaces: [[15, 16, 18] as const]
  });
  expect(dark).toBeGreaterThan(4.5);
});
