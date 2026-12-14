export interface ShortUrl {
  readonly host: string;
  /** Path, query and fragment, shortened in the middle when long. Empty for "/". */
  readonly rest: string;
}

/**
 * Splits a URL for display: the host in full, and the rest shortened in the middle so its start
 * and its end stay readable. Labels never truncate; web addresses are the only exception.
 */
export function shortUrl(url: string, max = 64): ShortUrl {
  let host: string;
  let rest: string;
  try {
    const parsed = new URL(url);
    host = parsed.host;
    rest = `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return { host: "", rest: middle(url, max) };
  }
  if (rest === "/") rest = "";
  return { host, rest: middle(rest, max) };
}

function middle(text: string, max: number): string {
  if (text.length <= max) return text;
  const head = Math.ceil((max - 1) * 0.4);
  const tail = max - 1 - head;
  return `${text.slice(0, head)}\u2026${text.slice(text.length - tail)}`;
}

/**
 * Splits a URL (or part of one) after each "/", "?", "&", "=", "#" and ".", so it can wrap at
 * those points instead of in the middle of a word. Joining the pieces gives the text back.
 */
export function urlPieces(text: string): string[] {
  return text.match(/[^/?&=#.]*(?:[/?&=#.]+|$)/gu)?.filter((piece) => piece !== "") ?? [];
}

export interface UrlLineParts {
  readonly host: string;
  /** The rest of the address up to the tail. On a narrow line this end is cut off. */
  readonly head: string;
  /** The last characters, always shown, so the line shortens in the middle. */
  readonly tail: string;
}

/**
 * Splits a URL for a one-line display that shortens in the middle: the host and the start of
 * the path may be cut off at their end, the tail never is. Joining the parts gives the
 * address without its scheme, so copying the line copies the whole address.
 */
export function urlLineParts(url: string, tailLength = 16): UrlLineParts {
  const parsed = URL.parse(url);
  const host = parsed === null ? "" : parsed.host;
  let rest = parsed === null ? url : `${parsed.pathname}${parsed.search}${parsed.hash}`;
  if (parsed !== null && rest === "/") rest = "";
  // Up to half the rest, so a short path still keeps its start and its end.
  const keep = Math.min(tailLength, Math.floor(rest.length / 2));
  if (keep < 4) return { host, head: rest, tail: "" };
  return { host, head: rest.slice(0, -keep), tail: rest.slice(-keep) };
}

/** The largest n in [0, max] for which `fits(n)` holds, given that it holds for 0. */
function largest(max: number, fits: (n: number) => boolean): number {
  let low = 0;
  let high = max;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (fits(mid)) low = mid;
    else high = mid - 1;
  }
  return low;
}

/**
 * Shortens an address in the middle to fit `width`, as measured by `measure`. The path's start
 * gives way first, then the host; the tail always stays. Returns the text to show, with one
 * ellipsis where characters were left out, or the whole address when it fits.
 */
export function fitUrl(
  parts: UrlLineParts,
  width: number,
  measure: (text: string) => number
): ShortUrl {
  const { host, head, tail } = parts;
  if (measure(`${host}${head}${tail}`) <= width) return { host, rest: `${head}${tail}` };
  const keepHead = (n: number): boolean => measure(`${host}${head.slice(0, n)}…${tail}`) <= width;
  if (keepHead(0)) {
    const n = largest(head.length - 1, keepHead);
    return { host, rest: `${head.slice(0, n)}…${tail}` };
  }
  const keepHost = (n: number): boolean => measure(`${host.slice(0, n)}…${tail}`) <= width;
  const n = keepHost(0) ? largest(host.length - 1, keepHost) : 0;
  return { host: `${host.slice(0, n)}…`, rest: tail };
}
