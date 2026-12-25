import { describe, expect, test } from "bun:test";
import { designLint, lintFile } from "../scripts/design-lint";

const rules = (file: string, source: string): string[] => lintFile(file, source).map((f) => f.rule);

describe("design lint", () => {
  test("the repository passes", () => {
    expect(designLint()).toEqual({ findings: [], staleLegacy: [] });
  });

  test("flags raw colors outside the token file", () => {
    expect(rules("src/x.css", "a { color: #333; }")).toEqual(["raw-color"]);
    expect(rules("src/x.css", "a { color:#0969da; }")).toEqual(["raw-color"]);
    expect(rules("src/x.css", "a { background: rgb(0 0 0 / 50%); }")).toEqual(["raw-color"]);
    expect(rules("src/x.tsx", 'const c = "#ffffff";')).toEqual(["raw-color"]);
    expect(rules("src/x.tsx", "style={{ color: oklch(0.5 0.1 200) }}")).toEqual(["raw-color"]);
  });

  test("allows tokens, selectors and the token file itself", () => {
    expect(rules("src/x.css", "a { color: var(--bl-muted); }")).toEqual([]);
    expect(rules("src/x.css", "#search, #add { flex: 1; }")).toEqual([]);
    expect(rules("src/x.css", "#fade,\n#add {\n  flex: 1;\n}")).toEqual([]);
    expect(rules("src/x.css", "a {\n  box-shadow:\n    0 1px #000,\n    0 2px #fff;\n}")).toEqual([
      "raw-color",
      "raw-color"
    ]);
    expect(rules("src/ui/theme.css", "--bl-bg: light-dark(#f6f6f7, #0f1012);")).toEqual([]);
  });

  test("flags Tailwind arbitrary values but not scale classes", () => {
    expect(rules("src/x.tsx", '<div class="p-[13px] text-muted">')).toEqual(["arbitrary-value"]);
    expect(rules("src/x.tsx", '<div class="hover:bg-[var(--x)]">')).toEqual(["arbitrary-value"]);
    expect(rules("src/x.tsx", '<div class="p-3 rounded-row bg-surface">')).toEqual([]);
    expect(rules("src/x.ts", "const first = list[0];")).toEqual([]);
  });

  test("flags spacing and sizes off the 4 px grid", () => {
    expect(rules("src/x.tsx", '<div class="gap-1.5 text-muted">')).toEqual(["off-grid"]);
    expect(rules("src/x.tsx", '<div class="hover:px-2.5">')).toEqual(["off-grid"]);
    expect(rules("src/x.tsx", '<div class="-mt-0.5">')).toEqual(["off-grid"]);
    expect(rules("src/x.tsx", '<div class="size-3.5">')).toEqual(["off-grid"]);
    expect(rules("src/x.tsx", '<div class="gap-2 px-3 h-9 min-w-0 w-1/2">')).toEqual([]);
    expect(rules("src/x.css", "a { padding: 1.125rem 0.5rem; }")).toEqual(["off-grid"]);
    expect(rules("src/x.css", "a { top: 2px; }")).toEqual(["off-grid"]);
    expect(rules("src/x.css", "a { width: 2.5rem; margin: -0.5rem 0 4px; }")).toEqual([]);
    expect(rules("src/x.css", "a { outline-offset: 2px; translate: 0 0.375rem; }")).toEqual([]);
  });

  test("flags dots and bullets used as separators", () => {
    expect(rules("src/x.tsx", "<span>{a} · {b}</span>")).toEqual(["separator"]);
    expect(rules("src/x.tsx", "<span>{a} • {b}</span>")).toEqual(["separator"]);
    expect(rules("src/x.tsx", "<span>{a}</span>")).toEqual([]);
  });

  test("flags English text written into a component", () => {
    const flagged = [
      '<span class="x">Browse</span>',
      "<h1>Settings</h1>",
      "          Show more",
      "          Where is the History file?",
      '<button aria-label="Next day">',
      'title="Search (/ or Ctrl+K)"'
    ];
    for (const line of flagged) expect(rules("src/x.tsx", line)).toEqual(["untranslated"]);
  });

  test("allows catalog lookups, the product name and code", () => {
    const fine = [
      "<h1>{t().settings.title}</h1>",
      "          Browser Lens",
      '<button aria-label={t().history.nextDay} id="next-day">',
      "  SelectionBar,",
      "const chains = new Map<string, Hop[]>();"
    ];
    for (const line of fine) expect(rules("src/x.tsx", line)).toEqual([]);
  });
});
