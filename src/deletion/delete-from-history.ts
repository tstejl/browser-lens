import { guardDeletion, type DeletionGuard, type DeletionKind, type GuardResult } from "./guard";

/**
 * The only place in the extension that removes anything from browser history.
 * test/deletion-choke-point.test.ts fails if any other file calls chrome.history.delete*.
 */
export async function deleteFromHistory(
  urls: readonly string[],
  kind: DeletionKind,
  guard: DeletionGuard
): Promise<GuardResult> {
  const result = await guardDeletion(urls, kind, guard);
  await Promise.all(result.allowed.map((url) => chrome.history.deleteUrl({ url })));
  return result;
}
