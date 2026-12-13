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
