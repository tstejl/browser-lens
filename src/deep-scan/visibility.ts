/**
 * Chromium's rule for which visits its history UI (and chrome.history.search) shows.
 * components/history/core/browser/visit_database.cc, TransitionIsVisible.
 */

const CORE_MASK = 0xff;
const CHAIN_END = 0x20000000;
const AUTO_SUBFRAME = 3;
const MANUAL_SUBFRAME = 4;
const KEYWORD_GENERATED = 10;

export type HiddenReason = "redirect hop" | "embedded page" | "keyword";

/** The History file stores transitions as signed 32-bit integers. */
function unsigned(transition: number): number {
  return transition >>> 0;
}

export function isVisibleTransition(transition: number): boolean {
  const value = unsigned(transition);
  const core = value & CORE_MASK;
  return (
    (value & CHAIN_END) !== 0 &&
    core !== AUTO_SUBFRAME &&
    core !== MANUAL_SUBFRAME &&
    core !== KEYWORD_GENERATED
  );
}

/** Why a hidden visit is hidden. Only meaningful when isVisibleTransition is false. */
export function hiddenReason(transition: number): HiddenReason {
  const core = unsigned(transition) & CORE_MASK;
  if (core === AUTO_SUBFRAME || core === MANUAL_SUBFRAME) return "embedded page";
  if (core === KEYWORD_GENERATED) return "keyword";
  // Not the end of its redirect chain.
  return "redirect hop";
}

/** Chromium stores times as microseconds since 1601-01-01 UTC. */
export function chromeTimeToMs(time: number): number {
  return Math.round(time / 1000 - 11_644_473_600_000);
}
