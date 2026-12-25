/**
 * Design lint: keeps the UI on the design tokens defined in src/ui/theme.css.
 *
 * Rules, applied to every .css, .ts, .tsx and .html file under src/:
 *  - raw-color: no hex colors or color functions (rgb, hsl, oklch, ...) outside theme.css.
 *    Use a token: var(--bl-muted) in CSS, or a Tailwind class such as text-muted.
 *  - arbitrary-value: no Tailwind arbitrary values like p-[13px] or text-[#333]. Use the scale.
 *  - separator: no middle dots or bullets joining facts in UI text. Use layout instead.
 *  - off-grid: spacing, sizes and positions sit on the 4 px grid. In classes that means whole
 *    Tailwind steps (gap-2, not gap-1.5); in CSS, padding, margin, gap, sizes and offsets in rem
 *    or px must be multiples of 0.25rem or 4px. Borders, outlines and motion offsets are exempt.
 *  - untranslated: no English text written into a .tsx component. Text comes from the catalogs in
 *    src/i18n/ through t(), so it exists in every language.
 *
 * Files written before the design system are listed in LEGACY with the rule they still break, and
 * are skipped for that rule only. The list may only shrink: an entry whose file no longer breaks
 * its rule fails the lint until it is removed, so each redesigned page drops off for good.
 *
 * Usage: bun scripts/design-lint.ts
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { Glob } from "bun";

const ROOT = path.join(import.meta.dirname, "..");
const TOKEN_FILE = "src/ui/theme.css";
const LEGACY = new Set<string>([]);

type Rule = "raw-color" | "arbitrary-value" | "separator" | "off-grid" | "untranslated";
interface Finding {
  file: string;
  line: number;
  rule: Rule;
  text: string;
}

const COLOR_FUNCTION = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/u;
const HEX = String.raw`#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b`;
// In CSS, only text inside a { } block is checked, so selectors like #add are not colors.
const CSS_HEX = new RegExp(HEX, "iu");
// In code, a hex color starts a string literal or follows "color: " inside one.
const CODE_HEX = new RegExp(String.raw`(?:["'\x60]|:\s*)${HEX}`, "iu");
const ARBITRARY_VALUE = /(?:^|[\s"'`])!?[a-z][\w:-]*-\[[^\]\s]+\]/u;
const SEPARATOR = /[·•∙⋅]/u;
// A spacing, size or position class with a half step, such as gap-1.5 or px-2.5.
const OFF_GRID_CLASS =
  /(?:^|[\s"'`:])-?(?:p[xytblrse]?|m[xytblrse]?|gap(?:-[xy])?|space-[xy]|(?:min-|max-)?[wh]|size|top|bottom|left|right|start|end|inset(?:-[xy])?|basis|scroll-[mp][tblr]|indent)-\d+\.\d+(?![\w.])/u;
// CSS properties whose lengths must sit on the grid.
const GRID_PROPERTY =
  /^\s*(?:padding|margin|gap|row-gap|column-gap|width|height|min-width|min-height|max-width|max-height|top|right|bottom|left|inset)(?:-[a-z-]+)?\s*:(.*)$/u;
const LENGTH = /(-?\d*\.?\d+)(rem|px)\b/gu;

// UI text written into a component. JSX text sits between tags or, as formatted, on a line of its
// own; the attributes are the ones a person reads or a screen reader speaks.
const JSX_TEXT = /^\s+[A-Z][\w' .?!-]*[\w.?!]$|[\w"}]>\s*[A-Z][a-z][^<{]*</u;
const TEXT_ATTRIBUTE =
  /(?:^|\s)(?:label|title|aria-label|placeholder|detail|text|about|alt)="[^"]*[A-Za-z]{2}[^"]*"/u;
/** The product's name is the same in every language. */
const PRODUCT_NAME = "Browser Lens";

/** Whether a line of a component holds English text that belongs in the catalogs. */
function isUntranslated(line: string): boolean {
  return line.trim() !== PRODUCT_NAME && (JSX_TEXT.test(line) || TEXT_ATTRIBUTE.test(line));
}

/** Whether a CSS declaration line puts a grid property off the 4 px grid. */
export function offGridDeclaration(declaration: string): boolean {
  const match = GRID_PROPERTY.exec(declaration);
  if (match === null) return false;
  for (const [, number, unit] of (match[1] ?? "").matchAll(LENGTH)) {
    const px = Number(number) * (unit === "rem" ? 16 : 1);
    if (px % 4 !== 0) return true;
  }
  return false;
}

export function lintFile(file: string, source: string): Finding[] {
  const findings: Finding[] = [];
  const isToken = file === TOKEN_FILE;
  const isCss = file.endsWith(".css");
  let depth = 0;
  for (const [index, line] of source.split("\n").entries()) {
    // CSS text that sits inside a block on this line (selectors before "{" are left out).
    let declarations = "";
    if (isCss) {
      for (const char of line) {
        if (char === "{") depth += 1;
        else if (char === "}") depth = Math.max(0, depth - 1);
        else if (depth > 0) declarations += char;
      }
    }
    const at = (rule: Rule): void => {
      findings.push({ file, line: index + 1, rule, text: line.trim() });
    };
    const code = line.trimStart();
    if (code.startsWith("//") || code.startsWith("*") || code.startsWith("/*")) continue;
    const hex = isCss ? CSS_HEX.test(declarations) : CODE_HEX.test(line);
    if (!isToken && (hex || COLOR_FUNCTION.test(line))) at("raw-color");
    if (!isCss && ARBITRARY_VALUE.test(line)) at("arbitrary-value");
    if (SEPARATOR.test(line)) at("separator");
    if (file.endsWith(".tsx") && isUntranslated(line)) at("untranslated");
    if (isCss ? !isToken && offGridDeclaration(declarations) : OFF_GRID_CLASS.test(line)) {
      at("off-grid");
    }
  }
  return findings;
}

export function designLint(): { findings: Finding[]; staleLegacy: string[] } {
  const findings: Finding[] = [];
  const legacyHits = new Set<string>();
  for (const file of new Glob("src/**/*.{css,ts,tsx,html}").scanSync({ cwd: ROOT })) {
    const rel = file.split(path.sep).join("/");
    for (const finding of lintFile(rel, readFileSync(path.join(ROOT, rel), "utf8"))) {
      const key = `${rel} ${finding.rule}`;
      if (LEGACY.has(key)) {
        legacyHits.add(key);
        continue;
      }
      findings.push(finding);
    }
  }
  const staleLegacy = [...LEGACY].filter((file) => !legacyHits.has(file));
  return { findings, staleLegacy };
}

if (import.meta.main) {
  const { findings, staleLegacy } = designLint();
  for (const f of findings) console.error(`${f.file}:${f.line}  ${f.rule}  ${f.text}`);
  for (const entry of staleLegacy) {
    console.error(`${entry}  fixed: remove this entry from LEGACY in scripts/design-lint.ts`);
  }
  const problems = findings.length + staleLegacy.length;
  if (problems > 0) {
    console.error(`\ndesign-lint: ${problems} problem(s). Tokens live in ${TOKEN_FILE}.`);
    process.exit(1);
  }
  console.log("design-lint: ok");
}
