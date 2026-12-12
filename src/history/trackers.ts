/**
 * Query parameters (and Amazon-style path segments) that exist for tracking rather than
 * for the page's content. Used to flag kept entries that carry tracking junk.
 */

const EXACT = new Set([
  "fbclid",
  "gclid",
  "gclsrc",
  "dclid",
  "gbraid",
  "wbraid",
  "msclkid",
  "yclid",
  "twclid",
  "ttclid",
  "li_fat_id",
  "igshid",
  "igsh",
  "mc_cid",
  "mc_eid",
  "_hsenc",
  "_hsmi",
  "mkt_tok",
  "vero_id",
  "wickedid",
  "oly_anon_id",
  "oly_enc_id",
  "s_cid",
  "spm",
  "scm",
  "ref",
  "ref_src",
  "ref_url",
  "si",
  "pp",
  "feature",
  "trk",
  "srsltid"
]);

const PREFIXES = ["utm_", "pf_rd_", "pd_rd_", "ref_", "_ga", "hsa_", "trk_"];

/** Tracking parameter names in the URL, in order of appearance. Empty if none or not a URL. */
export function trackerParams(url: string): string[] {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return [];
  }
  const found: string[] = [];
  for (const name of parsed.searchParams.keys()) {
    const lower = name.toLowerCase();
    if (
      (EXACT.has(lower) || PREFIXES.some((prefix) => lower.startsWith(prefix))) &&
      !found.includes(name)
    ) {
      found.push(name);
    }
  }
  // Amazon puts tracking in the path: /dp/B0XXXX/ref=sr_1_3
  if (/\/ref=[^/?#]+/i.test(parsed.pathname)) found.push("/ref=");
  return found;
}
