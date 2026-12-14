import { parseQuery } from "./query";

/** A site in history, with how many pages it has. */
export interface SiteCount {
  readonly host: string;
  readonly pages: number;
}

/** What the menu under the search field shows for the text typed so far. */
export type SearchHelp =
  | { readonly kind: "syntax" }
  | { readonly kind: "sites"; readonly sites: readonly SiteCount[] }
  | { readonly kind: "regex"; readonly error: string | null }
  | null;

/** Sites suggested after "site:". */
const SITES_SHOWN = 6;

/** The word being typed: the text after the last space. */
function lastToken(value: string): string {
  return /\S*$/u.exec(value)?.[0] ?? "";
}

/**
 * The help for a search: the ways to search while it is empty, sites from history while a
 * `site:` word is typed, and the regex flavour (or its error) while a `re:` word is typed.
 */
export function searchHelp(value: string, sites: readonly SiteCount[]): SearchHelp {
  if (value.trim() === "") return { kind: "syntax" };
  const token = lastToken(value);
  if (token.startsWith("site:")) {
    const typed = token.slice(5).toLowerCase();
    const found = sites
      .filter((site) => site.host.includes(typed))
      .toSorted((a, b) => b.pages - a.pages || a.host.localeCompare(b.host))
      .slice(0, SITES_SHOWN);
    // Once the word names one site exactly, there is nothing left to suggest.
    const done = found.length === 1 && found[0]?.host === typed;
    return found.length === 0 || done ? null : { kind: "sites", sites: found };
  }
  if (token.startsWith("re:")) {
    const parsed = parseQuery(value);
    return { kind: "regex", error: parsed.ok ? null : parsed.error };
  }
  return null;
}

/** The search with its last word replaced, as picking a suggestion does. */
export function replaceLastToken(value: string, token: string): string {
  return value.replace(/\S*$/u, token);
}

/** Pages per site (www. folded in), for the site suggestions. */
export function siteCounts(urls: readonly string[]): SiteCount[] {
  const counts = new Map<string, number>();
  for (const url of urls) {
    const host = URL.parse(url)?.hostname.replace(/^www\./u, "") ?? "";
    if (host !== "") counts.set(host, (counts.get(host) ?? 0) + 1);
  }
  return [...counts].map(([host, pages]) => ({ host, pages }));
}
