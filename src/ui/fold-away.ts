import { durationMs } from "./motion";

/**
 * The element that folds for `row`: its outermost `[data-fold]` ancestor whose rows (every
 * descendant with `attribute`) are all going, or the row itself. An hour or a day that empties
 * then closes as one block instead of as a stack of rows under a header that stays behind.
 */
function foldTarget(
  row: HTMLElement,
  going: ReadonlySet<HTMLElement>,
  attribute: string
): HTMLElement {
  let target = row;
  for (let node = row.parentElement; node !== null; node = node.parentElement) {
    if (!node.hasAttribute("data-fold")) continue;
    const inside = node.querySelectorAll<HTMLElement>(`[${attribute}]`);
    if ([...inside].every((item) => going.has(item))) target = node;
    else break;
  }
  return target;
}

/**
 * The flex or grid gap next to an element, which a fold must close too or it snaps shut when the
 * element is removed: the gap above it, or below it when it is the first item.
 */
function gapOf(
  element: HTMLElement,
  folding: ReadonlySet<HTMLElement>
): { top: number; bottom: number } {
  const parent = element.parentElement;
  if (parent === null) return { top: 0, bottom: 0 };
  const gap = Number.parseFloat(getComputedStyle(parent).rowGap);
  if (!Number.isFinite(gap)) return { top: 0, bottom: 0 };
  if (element.previousElementSibling !== null) return { top: gap, bottom: 0 };
  const next = element.nextElementSibling;
  const closesBelow = next instanceof HTMLElement && !folding.has(next);
  return { top: 0, bottom: closesBelow ? gap : 0 };
}

/**
 * Folds list rows away before they are removed, over `--bl-duration-base` (0 under reduced
 * motion). Content fades in the first part, so adjacent rows close as one band rather than as
 * separate strips, and an hour or day that empties closes whole, gap included. Resolves when
 * everything is closed, so the caller can then drop the rows and nothing below jumps.
 */
export async function foldAway(
  rows: readonly HTMLElement[],
  attribute = "data-row"
): Promise<void> {
  if (rows.length === 0) return;
  const duration = durationMs("base");
  if (duration === 0) return;
  const easing =
    getComputedStyle(document.documentElement).getPropertyValue("--bl-ease").trim() || "ease-out";
  const going = new Set(rows);
  const targets = [...new Set(rows.map((row) => foldTarget(row, going, attribute)))];
  const folding = new Set(targets);
  const animations = targets.map((element) => {
    element.style.overflow = "hidden";
    const style = getComputedStyle(element);
    const gap = gapOf(element, folding);
    return element.animate(
      [
        {
          height: `${String(element.offsetHeight)}px`,
          marginTop: style.marginTop,
          marginBottom: style.marginBottom,
          opacity: 1,
          offset: 0
        },
        { opacity: 0, offset: 0.4 },
        {
          height: "0px",
          opacity: 0,
          paddingTop: "0px",
          paddingBottom: "0px",
          borderTopWidth: "0px",
          borderBottomWidth: "0px",
          marginTop: `${String(-gap.top)}px`,
          marginBottom: `${String(-gap.bottom)}px`,
          offset: 1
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
