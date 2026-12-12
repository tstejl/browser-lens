/**
 * History search syntax. Terms are ANDed:
 *   word          URL or title contains it (case-insensitive)
 *   site:host     host is host or a subdomain of it
 *   re:pattern    URL matches the regex
 */

export interface HistoryEntry {
  readonly url: string;
  readonly title: string;
  readonly lastVisitTime: number;
  readonly visitCount: number;
  readonly typedCount: number;
}

type Term =
  | { readonly kind: "text"; readonly value: string }
  | { readonly kind: "site"; readonly host: string }
  | { readonly kind: "regex"; readonly regex: RegExp };

export type ParsedQuery =
  | { readonly ok: true; readonly terms: readonly Term[] }
  | { readonly ok: false; readonly error: string };

export function parseQuery(source: string): ParsedQuery {
  const terms: Term[] = [];
  for (const token of source
    .trim()
    .split(/\s+/)
    .filter((part) => part !== "")) {
    if (token.startsWith("site:") && token.length > 5) {
      terms.push({ kind: "site", host: token.slice(5).toLowerCase().replace(/^\.+/, "") });
    } else if (token.startsWith("re:") && token.length > 3) {
      try {
        terms.push({ kind: "regex", regex: new RegExp(token.slice(3), "i") });
      } catch (error: unknown) {
        return { ok: false, error: error instanceof Error ? error.message : "Invalid regex" };
      }
    } else {
      terms.push({ kind: "text", value: token.toLowerCase() });
    }
  }
  return { ok: true, terms };
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
}

export function matches(entry: HistoryEntry, terms: readonly Term[]): boolean {
  return terms.every((term) => {
    switch (term.kind) {
      case "text":
        return (
          entry.url.toLowerCase().includes(term.value) ||
          entry.title.toLowerCase().includes(term.value)
        );
      case "site": {
        const host = hostOf(entry.url);
        return host === term.host || host.endsWith(`.${term.host}`);
      }
      case "regex":
        return term.regex.test(entry.url);
    }
  });
}

export function toEntry(item: chrome.history.HistoryItem): HistoryEntry | null {
  if (item.url === undefined) return null;
  return {
    url: item.url,
    title: item.title ?? "",
    lastVisitTime: item.lastVisitTime ?? 0,
    visitCount: item.visitCount ?? 0,
    typedCount: item.typedCount ?? 0
  };
}
