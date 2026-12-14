/**
 * A duration token in milliseconds, read from the page. Browsers may serialise the computed
 * value in seconds (".18s") or milliseconds ("180ms"); both are handled. Under reduced motion
 * the tokens are 0, so this returns 0.
 */
export function durationMs(token: "fast" | "base" | "slow" | "reveal"): number {
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(`--bl-duration-${token}`)
    .trim();
  return parseDuration(raw);
}

/** "180ms" or ".18s" to 180. Anything unreadable is 0, so nothing waits on a broken value. */
export function parseDuration(raw: string): number {
  const value = Number.parseFloat(raw);
  if (!Number.isFinite(value) || value < 0) return 0;
  return raw.endsWith("ms") ? value : raw.endsWith("s") ? value * 1000 : value;
}
