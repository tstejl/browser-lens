/** Runs `step` on each item, one after another (browser steps must not overlap). */
export async function inTurn<T, R>(
  items: readonly T[],
  step: (item: T) => Promise<R>
): Promise<R[]> {
  return items.reduce<Promise<R[]>>(
    async (previous, item) => [...(await previous), await step(item)],
    Promise.resolve([])
  );
}

/** Checks every 100 ms until `check` is true or the attempts run out. Returns the last result. */
export async function waitUntil(
  check: () => Promise<boolean>,
  attemptsLeft = 100
): Promise<boolean> {
  if (await check()) return true;
  if (attemptsLeft <= 1) return false;
  await Bun.sleep(100);
  return waitUntil(check, attemptsLeft - 1);
}
