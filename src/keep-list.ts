/**
 * Keep list: URLs that cleanup never touches. One rule per line:
 *   example.com          the domain and all its subdomains
 *   https://a.com/path   any URL starting with this
 *   =https://a.com/x     exactly this URL, character for character
 *   re:<regex>           any URL matching the regex
 *   # comment
 */

export type KeepRule =
  | { readonly kind: "domain"; readonly domain: string }
  | { readonly kind: "prefix"; readonly prefix: string }
  | { readonly kind: "exact"; readonly url: string }
  | { readonly kind: "regex"; readonly regex: RegExp };

export interface ParsedKeepList {
  readonly rules: readonly KeepRule[];
  readonly errors: readonly { readonly line: number; readonly message: string }[];
}

export function parseKeepList(source: string): ParsedKeepList {
  const rules: KeepRule[] = [];
  const errors: { line: number; message: string }[] = [];
  source.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (line === "" || line.startsWith("#")) return;
    if (line.startsWith("re:")) {
      try {
        rules.push({ kind: "regex", regex: new RegExp(line.slice(3)) });
      } catch (error: unknown) {
        errors.push({
          line: index + 1,
          message: error instanceof Error ? error.message : "Invalid regex"
        });
      }
    } else if (line.startsWith("=")) {
      rules.push({ kind: "exact", url: line.slice(1).trim() });
    } else if (line.includes("://")) {
      rules.push({ kind: "prefix", prefix: line });
    } else {
      rules.push({ kind: "domain", domain: line.toLowerCase().replace(/^\.+/, "") });
    }
  });
  return { rules, errors };
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
}

export function isKept(url: string, rules: readonly KeepRule[]): boolean {
  const host = hostOf(url);
  return rules.some((rule) => {
    switch (rule.kind) {
      case "domain":
        return host === rule.domain || host.endsWith(`.${rule.domain}`);
      case "prefix":
        return url.startsWith(rule.prefix);
      case "exact":
        return url === rule.url;
      case "regex":
        return rule.regex.test(url);
    }
  });
}

/** The four kinds of rule, as the keep list editor names them. */
export type RuleType = "site" | "starts-with" | "exact" | "pattern";

/** A rule line of the keep list, with its 1-based line number in the source. */
export interface KeepListLine {
  readonly line: number;
  readonly type: RuleType;
  /** What the user typed for this rule, without the type's prefix ("=", "re:"). */
  readonly value: string;
}

/** The rule lines of a keep list, in order. Comments, blank lines and broken lines are left out. */
export function keepListLines(source: string): KeepListLine[] {
  const lines: KeepListLine[] = [];
  source.split(/\r?\n/).forEach((raw, index) => {
    const parsed = parseKeepList(raw);
    const rule = parsed.rules[0];
    if (rule === undefined) return;
    const text = raw.trim();
    const line = index + 1;
    switch (rule.kind) {
      case "domain":
        lines.push({ line, type: "site", value: rule.domain });
        break;
      case "prefix":
        lines.push({ line, type: "starts-with", value: rule.prefix });
        break;
      case "exact":
        lines.push({ line, type: "exact", value: rule.url });
        break;
      case "regex":
        lines.push({ line, type: "pattern", value: text.slice(3) });
        break;
    }
  });
  return lines;
}

/** Why a value can't be a rule. The view words it in the shown language. */
export type RuleError =
  | { readonly kind: "empty" | "site" | "address" }
  /** `reason` is the browser's own, in English, such as "Unterminated group". */
  | { readonly kind: "regex"; readonly reason: string };

/**
 * The keep-list line for a new rule, or why the value can't be one. A full address typed as a
 * Site keeps only its host name.
 */
export function ruleLine(
  type: RuleType,
  input: string
):
  { readonly ok: true; readonly line: string } | { readonly ok: false; readonly error: RuleError } {
  const value = input.trim();
  if (value === "") return { ok: false, error: { kind: "empty" } };
  switch (type) {
    case "site": {
      const host = value.includes("://") ? hostOf(value) : value.toLowerCase().replace(/^\.+/, "");
      if (host === "" || /[\s/]/.test(host)) {
        return { ok: false, error: { kind: "site" } };
      }
      return { ok: true, line: host };
    }
    case "starts-with":
    case "exact": {
      if (hostOf(value) === "") {
        return { ok: false, error: { kind: "address" } };
      }
      return { ok: true, line: type === "exact" ? `=${value}` : value };
    }
    case "pattern": {
      const broken = parseKeepList(`re:${value}`).errors[0];
      if (broken !== undefined) {
        const reason = broken.message.replace(
          /^Invalid regular expression: (?:\/.*\/\w*: )?/su,
          ""
        );
        return { ok: false, error: { kind: "regex", reason } };
      }
      return { ok: true, line: `re:${value}` };
    }
  }
}

/** The keep list with one more line at the end. */
export function addLine(source: string, line: string): string {
  const trimmed = source.replace(/\s+$/, "");
  return trimmed === "" ? line : `${trimmed}\n${line}`;
}

/** The keep list with the given 1-based line replaced. Other lines stay as they are. */
export function replaceLine(source: string, line: number, text: string): string {
  return source
    .split(/\r?\n/)
    .map((current, index) => (index === line - 1 ? text : current))
    .join("\n");
}

/**
 * The same address with "www." added to or removed from its host, for a rule that matches
 * nothing because of that one difference. Null when the value is not an http(s) address.
 */
export function wwwVariant(value: string): string | null {
  const match = /^(https?:\/\/)(www\.)?([^/?#]+)(.*)$/iu.exec(value.trim());
  if (match === null) return null;
  const [, scheme = "", www, host = "", rest = ""] = match;
  return `${scheme}${www === undefined ? "www." : ""}${host}${rest}`;
}

/** The keep list without the given 1-based line. Other lines, comments included, stay as they are. */
export function removeLine(source: string, line: number): string {
  return source
    .split(/\r?\n/)
    .filter((_, index) => index !== line - 1)
    .join("\n");
}
