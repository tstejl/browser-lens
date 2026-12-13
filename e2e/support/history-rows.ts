import type { CoreTransition, SyntheticNavigation } from "./synthetic-history";

/**
 * Turns navigations into the rows Chromium writes to its History file, with the same
 * transition bits and from_visit links a real browser records. Pure, so a unit test can check
 * that Browser Lens's own reading of those bits (src/deep-scan) agrees.
 * Page transition values: ui/base/page_transition_types.h in Chromium.
 */

const CORE: Readonly<Record<CoreTransition, number>> = {
  link: 0,
  typed: 1,
  auto_bookmark: 2,
  form_submit: 7,
  reload: 8
};
const AUTO_SUBFRAME = 3;
const CHAIN_START = 0x10_00_00_00;
const CHAIN_END = 0x20_00_00_00;
const CLIENT_REDIRECT = 0x40_00_00_00;
const SERVER_REDIRECT = 0x80_00_00_00;

/** Microseconds since 1601-01-01 UTC, the clock Chromium's History file uses. */
export function toChromeTime(ms: number): number {
  return (ms + 11_644_473_600_000) * 1000;
}

export interface VisitRowSeed {
  /** 1-based position in the returned list; from_visit refers to it. */
  readonly index: number;
  readonly url: string;
  readonly title: string;
  readonly visitTime: number;
  /** Signed 32-bit, as SQLite stores it. */
  readonly transition: number;
  /** index of the visit this one came from, 0 for none. */
  readonly fromIndex: number;
  readonly typed: boolean;
}

export function visitRows(navigations: readonly SyntheticNavigation[]): VisitRowSeed[] {
  const rows: VisitRowSeed[] = [];
  const add = (row: Omit<VisitRowSeed, "index">): number => {
    rows.push({ ...row, index: rows.length + 1 });
    return rows.length;
  };
  for (const navigation of navigations) {
    const core = CORE[navigation.transition];
    const redirect = navigation.redirect === "server" ? SERVER_REDIRECT : CLIENT_REDIRECT;
    const chain = [...navigation.hops, navigation.page.url];
    let from = 0;
    chain.forEach((url, position) => {
      const first = position === 0;
      const last = position === chain.length - 1;
      const bits = core | (first ? CHAIN_START : redirect) | (last ? CHAIN_END : 0);
      from = add({
        url,
        title: last ? navigation.page.title : "",
        // A few milliseconds per hop, as real redirects take.
        visitTime: toChromeTime(navigation.time - (chain.length - 1 - position) * 40),
        transition: bits | 0,
        fromIndex: from,
        typed: first && navigation.transition === "typed"
      });
    });
    const parent = from;
    for (const frame of navigation.embedded) {
      add({
        url: frame.url,
        title: frame.title,
        visitTime: toChromeTime(navigation.time + 200),
        transition: AUTO_SUBFRAME | CHAIN_START | CHAIN_END | 0,
        fromIndex: parent,
        typed: false
      });
    }
  }
  return rows;
}
