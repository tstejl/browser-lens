import { describe, expect, test } from "bun:test";
import { designLint, lintFile } from "../scripts/design-lint";

const rules = (file: string, source: string): string[] => lintFile(file, source).map((f) => f.rule);

describe("design lint", () => {
  test("the repository passes", () => {
    expect(designLint()).toEqual({ findings: [], staleLegacy: [] });
  });

  test("flags raw colours outside the token file", () => {
    expect(rules("src/x.css", "a { color: #333; }")).toEqual(["raw-colour"]);
    expect(rules("src/x.css", "a { color:#0969da; }")).toEqual(["raw-colour"]);
    expect(rules("src/x.css", "a { background: rgb(0 0 0 / 50%); }")).toEqual(["raw-colour"]);
    expect(rules("src/x.tsx", 'const c = "#ffffff";')).toEqual(["raw-colour"]);
    expect(rules("src/x.tsx", "style={{ color: oklch(0.5 0.1 200) }}")).toEqual(["raw-colour"]);
  });

  test("allows tokens, selectors and the token file itself", () => {
    expect(rules("src/x.css", "a { color: var(--bl-muted); }")).toEqual([]);
    expect(rules("src/x.css", "#search, #add { flex: 1; }")).toEqual([]);
    expect(rules("src/x.css", "#fade,\n#add {\n  flex: 1;\n}")).toEqual([]);
    expect(rules("src/x.css", "a {\n  box-shadow:\n    0 1px #000,\n    0 2px #fff;\n}")).toEqual([
      "raw-colour",
      "raw-colour"
    ]);
    expect(rules("src/ui/theme.css", "--bl-bg: light-dark(#f6f6f7, #0f1012);")).toEqual([]);
  });

  test("flags Tailwind arbitrary values but not scale classes", () => {
    expect(rules("src/x.tsx", '<div class="p-[13px] text-muted">')).toEqual(["arbitrary-value"]);
    expect(rules("src/x.tsx", '<div class="hover:bg-[var(--x)]">')).toEqual(["arbitrary-value"]);
    expect(rules("src/x.tsx", '<div class="p-3 rounded-row bg-surface">')).toEqual([]);
    expect(rules("src/x.ts", "const first = list[0];")).toEqual([]);
  });

  test("flags dots and bullets used as separators", () => {
    expect(rules("src/x.tsx", "<span>{a} · {b}</span>")).toEqual(["separator"]);
    expect(rules("src/x.tsx", "<span>{a} • {b}</span>")).toEqual(["separator"]);
    expect(rules("src/x.tsx", "<span>{a}</span>")).toEqual([]);
  });
});
