/**
 * Retention rules for hidden hops (DESIGN §5.5). One rule per line:
 *   * 7d                     every hop, after 7 days
 *   accounts.google.com 1h   hops on this domain and its subdomains, after 1 hour
 *   # comment
 * The most specific domain wins; `*` applies when no domain matches. Units: m, h, d.
 */

export interface RetentionRule {
  /** Lower-case domain, or "*" for the default. */
  readonly domain: string;
  readonly ms: number;
}

/** What is wrong with a line. The settings view words it in the shown language. */
export type RetentionError =
  | { readonly line: number; readonly kind: "format" }
  | { readonly line: number; readonly kind: "duplicate"; readonly site: string };

export interface ParsedRetention {
  readonly rules: readonly RetentionRule[];
  readonly errors: readonly RetentionError[];
}

const UNIT_MS = { m: 60_000, h: 3_600_000, d: 86_400_000 } as const;
const LINE = /^(\*|[a-z0-9.-]+)\s+(\d{1,6})([mhd])$/i;

function isUnit(value: string): value is keyof typeof UNIT_MS {
  return value in UNIT_MS;
}

export function parseRetention(source: string): ParsedRetention {
  const rules: RetentionRule[] = [];
  const errors: RetentionError[] = [];
  const seen = new Set<string>();
  source.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (line === "" || line.startsWith("#")) return;
    const match = LINE.exec(line);
    const [, domainPart, amount, unit] = match ?? [];
    if (domainPart === undefined || amount === undefined || unit === undefined) {
      errors.push({ line: index + 1, kind: "format" });
      return;
    }
    const lowerUnit = unit.toLowerCase();
    if (!isUnit(lowerUnit)) return;
    const domain = domainPart.toLowerCase().replace(/^\.+/, "");
    if (seen.has(domain)) {
      errors.push({ line: index + 1, kind: "duplicate", site: domain });
      return;
    }
    seen.add(domain);
    rules.push({ domain, ms: Number(amount) * UNIT_MS[lowerUnit] });
  });
  return { rules, errors };
}

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

/** How long hops of this URL are kept, or null if no rule applies. */
export function retentionFor(url: string, rules: readonly RetentionRule[]): number | null {
  const host = hostOf(url);
  if (host === null) return null;
  let best: RetentionRule | null = null;
  for (const rule of rules) {
    if (rule.domain === "*") continue;
    const applies = host === rule.domain || host.endsWith(`.${rule.domain}`);
    if (applies && (best === null || rule.domain.length > best.domain.length)) best = rule;
  }
  return (best ?? rules.find((rule) => rule.domain === "*"))?.ms ?? null;
}
