import { hostOf } from "./domains";
import type { HistoryEntry } from "./query";

/** Visits to the same site further apart than this start a new session. */
export const SESSION_GAP_MS = 30 * 60_000;

export interface BrowsingSession {
  /** Host without a leading "www.". */
  readonly site: string;
  readonly start: number;
  readonly end: number;
  /** Pages in the session, oldest first. */
  readonly entries: readonly HistoryEntry[];
}

export function siteOf(url: string): string {
  return hostOf(url).replace(/^www\./, "");
}

/**
 * Groups pages into per-site sessions: a site's pages whose last visits are at most
 * `gapMs` apart belong together. Newest session first. Each page is in exactly one
 * session (by its last visit), so deleting a session never reaches other sessions' pages.
 */
export function groupSessions(
  entries: readonly HistoryEntry[],
  gapMs = SESSION_GAP_MS
): BrowsingSession[] {
  const bySite = new Map<string, HistoryEntry[]>();
  for (const entry of entries) {
    const site = siteOf(entry.url);
    if (site === "") continue;
    const list = bySite.get(site) ?? [];
    list.push(entry);
    bySite.set(site, list);
  }
  const sessions: BrowsingSession[] = [];
  for (const [site, list] of bySite) {
    const sorted = list.toSorted((a, b) => a.lastVisitTime - b.lastVisitTime);
    let current: HistoryEntry[] = [];
    const flush = (): void => {
      const first = current[0];
      const last = current.at(-1);
      if (first !== undefined && last !== undefined) {
        sessions.push({
          site,
          start: first.lastVisitTime,
          end: last.lastVisitTime,
          entries: current
        });
      }
      current = [];
    };
    for (const entry of sorted) {
      const previous = current.at(-1);
      if (previous !== undefined && entry.lastVisitTime - previous.lastVisitTime > gapMs) flush();
      current.push(entry);
    }
    flush();
  }
  return sessions.toSorted((a, b) => b.end - a.end);
}

/** A short label: the site and the title of the session's most visited page. */
export function describeSession(session: BrowsingSession): string {
  const top = session.entries.toSorted((a, b) => b.visitCount - a.visitCount)[0];
  const title = top?.title.trim() ?? "";
  return title === "" ? session.site : `${session.site}: ${title}`;
}
