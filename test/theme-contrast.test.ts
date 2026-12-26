import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * Reads the light and dark value of every color token in src/ui/theme.css and checks the pairs
 * the UI actually draws against WCAG 2.2 contrast: 4.5:1 for text, 3:1 for icons and other
 * non-text marks (success criteria 1.4.3 and 1.4.11).
 */
const CSS = readFileSync(path.join(import.meta.dirname, "..", "src", "ui", "theme.css"), "utf8");

type Mode = "light" | "dark";

function tokens(): Map<string, Record<Mode, string>> {
  const out = new Map<string, Record<Mode, string>>();
  const pattern = /--bl-([a-z-]+):\s*light-dark\(\s*(#[0-9a-f]{6})\s*,\s*(#[0-9a-f]{6})\s*\)/giu;
  for (const match of CSS.matchAll(pattern)) {
    const [, name, light, dark] = match;
    if (name !== undefined && light !== undefined && dark !== undefined) {
      out.set(name, { light, dark });
    }
  }
  return out;
}

const TOKENS = tokens();

function hex(name: string, mode: Mode): string {
  const token = TOKENS.get(name);
  if (token === undefined) throw new Error(`Missing color token --bl-${name}`);
  return token[mode];
}

function luminance(color: string): number {
  const channels = [1, 3, 5].map(
    (start) => Number.parseInt(color.slice(start, start + 2), 16) / 255
  );
  const [r = 0, g = 0, b = 0] = channels.map((c) =>
    c <= 0.040_45 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

const SURFACES = ["bg", "surface", "raised", "sel"];
const TEXT = 4.5;
const NON_TEXT = 3;
/**
 * The selected and hovered background (sidebar item, selected rows) has no WCAG minimum, since
 * the text on it carries the meaning. It still has to be visible at a glance against the
 * page and the panels it sits on, so it must differ from them by at least this ratio.
 */
const SELECTED = 1.12;

/** [foreground, background, minimum ratio] */
const PAIRS: [string, string, number][] = [
  ...["fg", "muted", "faint", "accent", "danger", "keep", "tracker", "hop", "domain"].flatMap(
    (fg) => SURFACES.map((bg): [string, string, number] => [fg, bg, TEXT])
  ),
  ...["fg", "muted", "faint", "accent"].map((fg): [string, string, number] => [
    fg,
    "accent-soft",
    TEXT
  ]),
  ...["fg", "muted", "keep", "tracker", "hop"].map((fg): [string, string, number] => [
    fg,
    "line",
    TEXT
  ]),
  ["accent-fg", "accent", TEXT],
  ["danger-fg", "danger", TEXT],
  // Checkbox fill and focus rings against the panels they sit on.
  ...SURFACES.map((bg): [string, string, number] => ["accent", bg, NON_TEXT])
];

/** The light and dark value of a translucent token, `light-dark(rgb(r g b / a%), rgb(...))`. */
function translucent(name: string, mode: Mode): [number, number, number, number] {
  const rgb = String.raw`rgb\((\d+) (\d+) (\d+) / (\d+)%\)`;
  const match = new RegExp(
    String.raw`--bl-${name}:\s*light-dark\(\s*${rgb},\s*${rgb}\s*\)`,
    "u"
  ).exec(CSS);
  if (match === null) throw new Error(`Missing translucent token --bl-${name}`);
  const values = match.slice(mode === "light" ? 1 : 5, mode === "light" ? 5 : 9).map(Number);
  const [r = 0, g = 0, b = 0, a = 0] = values;
  return [r, g, b, a / 100];
}

/** `name` laid over the solid color `under`, as a hex color. */
function over(name: string, under: string, mode: Mode): string {
  const [r, g, b, a] = translucent(name, mode);
  const base = [1, 3, 5].map((start) => Number.parseInt(under.slice(start, start + 2), 16));
  return `#${[r, g, b]
    .map((c, i) => Math.round(c * a + (base[i] ?? 0) * (1 - a)))
    .map((c) => c.toString(16).padStart(2, "0"))
    .join("")}`;
}

/**
 * Text on the floating bar's glass, laid over each surface a list can show under it (the blur
 * averages rows into these). Controls on the bar add their own glass fill on top.
 */
const GLASS_TEXT = ["fg", "muted", "danger"];
const UNDER_GLASS = ["bg", "surface", "sel", "line"];

describe("theme tokens", () => {
  test("the contrast formula matches known WCAG values", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });

  test("every color token has a light and a dark value", () => {
    const declared = [...CSS.matchAll(/--bl-([a-z-]+):\s*light-dark\(/gu)].map((m) => m[1]);
    const parsed = [...TOKENS.keys()];
    const notSolid = declared.filter((name) => !parsed.includes(name ?? ""));
    expect(notSolid).toEqual([
      "scrim",
      "glass",
      "glass-pop",
      "glass-control",
      "glass-solid",
      "glass-rim",
      "glass-edge"
    ]);
    expect(parsed).toHaveLength(19);
  });

  for (const mode of ["light", "dark"] as const) {
    test.each(["bg", "surface"])(`${mode}: sel stands out from %s`, (bg) => {
      expect(contrast(hex("sel", mode), hex(bg, mode))).toBeGreaterThanOrEqual(SELECTED);
    });
    test.each(UNDER_GLASS)(`${mode}: text on glass over %s reaches 4.5:1`, (under) => {
      for (const fill of ["glass", "glass-pop"]) {
        const glass = over(fill, hex(under, mode), mode);
        const control = over("glass-control", glass, mode);
        for (const fg of GLASS_TEXT) {
          expect(contrast(hex(fg, mode), glass)).toBeGreaterThanOrEqual(TEXT);
          expect(contrast(hex(fg, mode), control)).toBeGreaterThanOrEqual(TEXT);
        }
      }
    });
    test.each(PAIRS)(`${mode}: %s on %s reaches %d:1`, (fg, bg, minimum) => {
      expect(contrast(hex(fg, mode), hex(bg, mode))).toBeGreaterThanOrEqual(minimum);
    });
  }
});
