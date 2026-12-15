/**
 * The last check before anything leaves history. Every deletion goes through
 * `deleteFromHistory` (delete-from-history.ts), which applies this guard first.
 */

/** Where a deletion request comes from. */
export type DeletionKind =
  /** Pages the user picked in the history page and confirmed. */
  | "user-selected"
  /** Hidden entries the user picked in Deep Scan and confirmed. */
  | "deep-scan"
  /** Hidden hops removed automatically after their final page was deleted. */
  | "cascade-hop"
  /** Hidden hops removed automatically when their retention ran out. */
  | "retention";

type RefusalReason = "not-a-url" | "keep-list" | "has-visible-visits";

export interface DeletionGuard {
  readonly isKept: (url: string) => boolean;
  /** True if the URL has visits the history UI shows (deleteUrl would remove them too). */
  readonly hasVisibleVisits: (url: string) => Promise<boolean>;
}

export interface GuardResult {
  readonly allowed: readonly string[];
  readonly refused: readonly { readonly url: string; readonly reason: RefusalReason }[];
}

function isUrl(value: string): boolean {
  if (value.trim() !== value || value === "") return false;
  try {
    return new URL(value).href !== "";
  } catch {
    return false;
  }
}

/** Deletions nobody picked by hand: the cascade and retention rules. */
function isAutomatic(kind: DeletionKind): boolean {
  return kind === "cascade-hop" || kind === "retention";
}

/**
 * Decides which of `urls` may be deleted. Rules by kind:
 * - every kind: only well-formed URLs, each at most once;
 * - cascade-hop and retention: never a keep-list URL;
 * - cascade-hop and retention: never a URL that has visible visits (checked now, not
 *   when planned).
 * The user's own explicit picks (user-selected, deep-scan) may include keep-list pages: the keep
 * list only steers bulk selection, and selecting a row by hand overrides it. Bulk selection in the views
 * skips kept entries before the request gets here.
 */
export async function guardDeletion(
  urls: readonly string[],
  kind: DeletionKind,
  guard: DeletionGuard
): Promise<GuardResult> {
  const refused: { url: string; reason: RefusalReason }[] = [];
  const candidates: string[] = [];
  for (const url of new Set(urls)) {
    if (!isUrl(url)) refused.push({ url, reason: "not-a-url" });
    else if (isAutomatic(kind) && guard.isKept(url)) {
      refused.push({ url, reason: "keep-list" });
    } else candidates.push(url);
  }
  if (!isAutomatic(kind)) return { allowed: candidates, refused };

  const visible = await Promise.all(candidates.map((url) => guard.hasVisibleVisits(url)));
  const allowed: string[] = [];
  candidates.forEach((url, index) => {
    if (visible[index] === true) refused.push({ url, reason: "has-visible-visits" });
    else allowed.push(url);
  });
  return { allowed, refused };
}
