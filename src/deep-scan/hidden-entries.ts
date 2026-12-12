import { chromeTimeToMs, hiddenReason, isVisibleTransition, type HiddenReason } from "./visibility";

export interface VisitRow {
  readonly visitId: number;
  readonly urlId: number;
  readonly url: string;
  readonly title: string;
  readonly typedCount: number;
  readonly visitTime: number;
  readonly transition: number;
  readonly fromVisit: number;
}

export interface HiddenEntry {
  readonly url: string;
  readonly title: string;
  readonly hiddenVisits: number;
  /** Visible visits of the same URL. deleteUrl would remove those too. */
  readonly visibleVisits: number;
  readonly typedCount: number;
  readonly lastHiddenVisit: number;
  readonly reasons: readonly HiddenReason[];
  /** Pages the hidden visits' redirect chains ended on, if known. */
  readonly ledTo: readonly string[];
}

/** Collapses visit rows into one entry per URL that has at least one hidden visit. */
export function collectHiddenEntries(rows: readonly VisitRow[]): HiddenEntry[] {
  const byVisit = new Map<number, VisitRow>();
  const nextByVisit = new Map<number, VisitRow>();
  for (const row of rows) byVisit.set(row.visitId, row);
  for (const row of rows) {
    if (row.fromVisit !== 0 && byVisit.has(row.fromVisit)) nextByVisit.set(row.fromVisit, row);
  }
  /** Follows from_visit links forward to the visible page that ended the chain. */
  const finalPage = (start: VisitRow): string | null => {
    let current = nextByVisit.get(start.visitId);
    for (let steps = 0; current !== undefined && steps < 50; steps += 1) {
      if (isVisibleTransition(current.transition)) return current.url;
      current = nextByVisit.get(current.visitId);
    }
    return null;
  };

  interface Accumulator {
    url: string;
    title: string;
    hidden: number;
    visible: number;
    typedCount: number;
    last: number;
    reasons: Set<HiddenReason>;
    ledTo: Set<string>;
  }
  const byUrl = new Map<number, Accumulator>();
  for (const row of rows) {
    const acc = byUrl.get(row.urlId) ?? {
      url: row.url,
      title: row.title,
      hidden: 0,
      visible: 0,
      typedCount: row.typedCount,
      last: 0,
      reasons: new Set<HiddenReason>(),
      ledTo: new Set<string>()
    };
    if (isVisibleTransition(row.transition)) {
      acc.visible += 1;
    } else {
      acc.hidden += 1;
      acc.last = Math.max(acc.last, chromeTimeToMs(row.visitTime));
      acc.reasons.add(hiddenReason(row.transition));
      const final = finalPage(row);
      if (final !== null && final !== row.url) acc.ledTo.add(final);
    }
    byUrl.set(row.urlId, acc);
  }

  return [...byUrl.values()]
    .filter((acc) => acc.hidden > 0)
    .map((acc) => ({
      url: acc.url,
      title: acc.title,
      hiddenVisits: acc.hidden,
      visibleVisits: acc.visible,
      typedCount: acc.typedCount,
      lastHiddenVisit: acc.last,
      reasons: [...acc.reasons],
      ledTo: [...acc.ledTo]
    }))
    .toSorted((a, b) => b.lastHiddenVisit - a.lastHiddenVisit);
}
