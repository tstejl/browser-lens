/**
 * Design lint: keeps the UI on the design tokens defined in src/ui/theme.css.
 *
 * Rules, applied to every .css, .ts, .tsx and .html file under src/:
 *  - raw-colour: no hex colours or colour functions (rgb, hsl, oklch, ...) outside theme.css.
 *    Use a token: var(--bl-muted) in CSS, or a Tailwind class such as text-muted.
 *  - arbitrary-value: no Tailwind arbitrary values like p-[13px] or text-[#333]. Use the scale.
 *  - separator: no middle dots or bullets joining facts in UI text. Use layout instead.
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
const LEGACY = new Set([
  "src/history/history.css raw-colour",
  "src/options/options.css raw-colour",
  "src/history/deep-scan-view.tsx separator"
]);

type Rule = "raw-colour" | "arbitrary-value" | "separator";
interface Finding {
  file: string;
  line: number;
  rule: Rule;
  text: string;
}

const COLOUR_FUNCTION = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/u;
const HEX = String.raw`#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b`;
// In CSS, only text inside a { } block is checked, so selectors like #add are not colours.
const CSS_HEX = new RegExp(HEX, "iu");
// In code, a hex colour starts a string literal or follows "color: " inside one.
const CODE_HEX = new RegExp(String.raw`(?:["'\x60]|:\s*)${HEX}`, "iu");
const ARBITRARY_VALUE = /(?:^|[\s"'`])!?[a-z][\w:-]*-\[[^\]\s]+\]/u;
const SEPARATOR = /[·•∙⋅]/u;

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
    if (!isToken && (hex || COLOUR_FUNCTION.test(line))) at("raw-colour");
    if (!isCss && ARBITRARY_VALUE.test(line)) at("arbitrary-value");
    if (SEPARATOR.test(line)) at("separator");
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
