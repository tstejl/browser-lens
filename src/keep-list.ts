/**
 * Keep list: URLs that cleanup never touches. One rule per line:
 *   example.com          the domain and all its subdomains
 *   https://a.com/path   any URL starting with this
 *   re:<regex>           any URL matching the regex
 *   # comment
 */

export type KeepRule =
  | { readonly kind: "domain"; readonly domain: string }
  | { readonly kind: "prefix"; readonly prefix: string }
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
      case "regex":
        return rule.regex.test(url);
    }
  });
}
