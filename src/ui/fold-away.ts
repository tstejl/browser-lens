import { durationMs } from "./motion";

/** Where the pointer last was, so the row that slides under it after a fold can show its hover. */
let pointer: { x: number; y: number } | null = null;
if (typeof document !== "undefined") {
  document.addEventListener(
    "pointermove",
    (event) => {
      pointer = { x: event.clientX, y: event.clientY };
    },
    { passive: true }
  );
}

/**
 * After a fold, the row now under a still pointer gets `data-hover` at once, with no transition,
 * so its hover actions are there the moment it arrives. Without this the browser shows the row's
 * resting state (its time) until it notices the hover, then fades the actions in: a flicker.
 * The attribute leaves when the pointer does.
 */
function settleHover(): void {
  if (pointer === null) return;
  const under = document.elementFromPoint(pointer.x, pointer.y);
  const row = under?.closest<HTMLElement>("[data-hoverable]");
  if (row === null || row === undefined) return;
  row.setAttribute("data-hover", "");
  row.addEventListener("pointerleave", () => row.removeAttribute("data-hover"), { once: true });
}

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
  folding: ReadonlySet<HTMLElement>,
  last: HTMLElement = element
): { top: number; bottom: number } {
  const parent = element.parentElement;
  if (parent === null) return { top: 0, bottom: 0 };
  const gap = Number.parseFloat(getComputedStyle(parent).rowGap);
  if (!Number.isFinite(gap)) return { top: 0, bottom: 0 };
  if (element.previousElementSibling !== null) return { top: gap, bottom: 0 };
  const next = last.nextElementSibling;
  const closesBelow = next instanceof HTMLElement && !folding.has(next);
  return { top: 0, bottom: closesBelow ? gap : 0 };
}

/**
 * Splits fold targets into runs of adjacent siblings, in document order, so a run can close as
 * one block.
 */
function runsOf(targets: readonly HTMLElement[]): HTMLElement[][] {
  const folding = new Set(targets);
  const runs: HTMLElement[][] = [];
  for (const element of targets) {
    const previous = element.previousElementSibling;
    if (previous instanceof HTMLElement && folding.has(previous)) continue;
    const run = [element];
    for (
      let next = element.nextElementSibling;
      next instanceof HTMLElement && folding.has(next);
      next = next.nextElementSibling
    ) {
      run.push(next);
    }
    runs.push(run);
  }
  return runs;
}

/**
 * Folds list rows away before they are removed. Everything going fades out first
 * (`--bl-duration-fast`); then each run of adjacent rows closes as one block
 * (`--bl-duration-slow`): once a run is invisible, its first element takes the run's whole
 * height and the rest are hidden, so ten adjacent rows shrink like one instead of ten strips.
 * An hour or day that empties closes whole, gap included. No motion under reduced motion.
 * Resolves when everything is closed, so the caller can then drop the rows and nothing below
 * jumps.
 */
export async function foldAway(
  rows: readonly HTMLElement[],
  attribute = "data-row"
): Promise<void> {
  if (rows.length === 0) return;
  const fade = durationMs("fast");
  const close = durationMs("slow");
  if (close === 0) return;
  const root = getComputedStyle(document.documentElement);
  const easing = root.getPropertyValue("--bl-ease-snap").trim() || "ease-out";
  const going = new Set(rows);
  const targets = [...new Set(rows.map((row) => foldTarget(row, going, attribute)))];
  const folding = new Set(targets);

  await Promise.all(
    targets.map(
      async (element) =>
        element.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: fade,
          easing: "ease-out",
          fill: "forwards"
        }).finished
    )
  );

  // While rows slide, hover changes under a still pointer are instant: a row arriving under it
  // shows its hover state at once instead of fading it in (history.css).
  document.documentElement.setAttribute("data-folding", "");
  const closing = runsOf(targets).map((run) => {
    const [first] = run;
    if (first === undefined) return Promise.resolve();
    const last = run.at(-1) ?? first;
    const height = last.getBoundingClientRect().bottom - first.getBoundingClientRect().top;
    const style = getComputedStyle(first);
    const gap = gapOf(first, folding, last);
    for (const element of run.slice(1)) element.style.display = "none";
    first.style.overflow = "hidden";
    first.style.boxSizing = "border-box";
    return first.animate(
      [
        {
          height: `${String(height)}px`,
          minHeight: "0px",
          marginTop: style.marginTop,
          marginBottom: style.marginBottom,
          opacity: 0
        },
        {
          height: "0px",
          minHeight: "0px",
          opacity: 0,
          paddingTop: "0px",
          paddingBottom: "0px",
          borderTopWidth: "0px",
          borderBottomWidth: "0px",
          marginTop: `${String(-gap.top)}px`,
          marginBottom: `${String(-gap.bottom)}px`
        }
      ],
      { duration: close, easing, fill: "forwards" }
    ).finished;
  });
  await Promise.all(closing);
  settleHover();
  requestAnimationFrame(() => document.documentElement.removeAttribute("data-folding"));
}

/** The rendered rows of a list, found by a data attribute holding each row's key. */
export function rowsFor(attribute: string, keys: Iterable<string>): HTMLElement[] {
  const wanted = new Set(keys);
  return [...document.querySelectorAll<HTMLElement>(`[${attribute}]`)].filter((row) =>
    wanted.has(row.getAttribute(attribute) ?? "")
  );
}
