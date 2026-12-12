export interface Selection {
  readonly selected: ReadonlySet<string>;
  /** The last item clicked without Shift; the start of a Shift-click range. */
  readonly anchor: string | null;
}

export const EMPTY_SELECTION: Selection = { selected: new Set(), anchor: null };

/**
 * Applies a click on `target`. A plain click toggles it. A Shift-click sets every item
 * between the anchor and the target (in display order) to the target's new state.
 */
export function clickItem(
  order: readonly string[],
  current: Selection,
  target: string,
  shift: boolean
): Selection {
  const next = new Set(current.selected);
  const select = !next.has(target);
  const anchorIndex = current.anchor === null ? -1 : order.indexOf(current.anchor);
  const targetIndex = order.indexOf(target);
  if (shift && anchorIndex !== -1 && targetIndex !== -1) {
    const [from, to] =
      anchorIndex < targetIndex ? [anchorIndex, targetIndex] : [targetIndex, anchorIndex];
    for (const item of order.slice(from, to + 1)) {
      if (select) next.add(item);
      else next.delete(item);
    }
    return { selected: next, anchor: current.anchor };
  }
  if (select) next.add(target);
  else next.delete(target);
  return { selected: next, anchor: target };
}

/** Selects every item in `items` (keeping the rest), or clears them if all were selected. */
export function toggleAll(current: Selection, items: readonly string[]): Selection {
  const next = new Set(current.selected);
  const allSelected = items.length > 0 && items.every((item) => next.has(item));
  for (const item of items) {
    if (allSelected) next.delete(item);
    else next.add(item);
  }
  return { selected: next, anchor: current.anchor };
}

/** Adds every item in `items` to the selection. */
export function selectItems(current: Selection, items: readonly string[]): Selection {
  return { selected: new Set([...current.selected, ...items]), anchor: current.anchor };
}
