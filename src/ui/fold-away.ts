/**
 * Folds list rows away before they are removed: height, padding and margin close while the row
 * fades, over `--bl-duration-base` (0 under reduced motion). Resolves when the rows are closed,
 * so the caller can then drop them from its list and the rows below never jump.
 */
export async function foldAway(rows: readonly HTMLElement[]): Promise<void> {
  if (rows.length === 0) return;
  const style = getComputedStyle(document.documentElement);
  const duration = Number.parseFloat(style.getPropertyValue("--bl-duration-base")) || 0;
  if (duration === 0) return;
  const easing = style.getPropertyValue("--bl-ease").trim() || "ease-out";
  const animations = rows.map((row) => {
    row.style.overflow = "hidden";
    return row.animate(
      [
        { height: `${String(row.offsetHeight)}px`, opacity: 1 },
        {
          height: "0px",
          opacity: 0,
          paddingTop: "0px",
          paddingBottom: "0px",
          marginTop: "0px",
          marginBottom: "0px"
        }
      ],
      { duration, easing, fill: "forwards" }
    );
  });
  await Promise.all(animations.map(async (animation) => animation.finished));
}

/** The rendered rows of a list, found by a data attribute holding each row's key. */
export function rowsFor(attribute: string, keys: Iterable<string>): HTMLElement[] {
  const wanted = new Set(keys);
  return [...document.querySelectorAll<HTMLElement>(`[${attribute}]`)].filter((row) =>
    wanted.has(row.getAttribute(attribute) ?? "")
  );
}
