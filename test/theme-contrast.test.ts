import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * Reads the light and dark value of every colour token in src/ui/theme.css and checks the pairs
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
  if (token === undefined) throw new Error(`Missing colour token --bl-${name}`);
  return token[mode];
}

function luminance(colour: string): number {
  const channels = [1, 3, 5].map(
    (start) => Number.parseInt(colour.slice(start, start + 2), 16) / 255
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

describe("theme tokens", () => {
  test("the contrast formula matches known WCAG values", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });

  test("every colour token has a light and a dark value", () => {
    const declared = [...CSS.matchAll(/--bl-([a-z-]+):\s*light-dark\(/gu)].map((m) => m[1]);
    const parsed = [...TOKENS.keys()];
    const notSolid = declared.filter((name) => !parsed.includes(name ?? ""));
    expect(notSolid).toEqual(["scrim"]);
    expect(parsed).toHaveLength(19);
  });

  for (const mode of ["light", "dark"] as const) {
    test.each(["bg", "surface"])(`${mode}: sel stands out from %s`, (bg) => {
      expect(contrast(hex("sel", mode), hex(bg, mode))).toBeGreaterThanOrEqual(SELECTED);
    });
    test.each(PAIRS)(`${mode}: %s on %s reaches %d:1`, (fg, bg, minimum) => {
      expect(contrast(hex(fg, mode), hex(bg, mode))).toBeGreaterThanOrEqual(minimum);
    });
  }
});
