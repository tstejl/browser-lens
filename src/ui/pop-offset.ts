interface Edges {
  readonly top: number;
  readonly bottom: number;
}

/**
 * Where a panel that opens from the action bar goes, relative to the element it is positioned
 * in: `gap` beyond the bar's outer edge, below a bar at the top and above one at the bottom.
 * Measuring from the bar, not from the button that opens the panel, keeps every panel the same
 * distance from the bar whatever the button's height.
 */
export function popOffset(
  card: Edges,
  parent: Edges,
  position: "top" | "bottom",
  gap: number
): { top: number } | { bottom: number } {
  return position === "top"
    ? { top: card.bottom - parent.top + gap }
    : { bottom: parent.bottom - card.top + gap };
}

/** A CSS length in px or rem, as `getPropertyValue` returns a custom property, in px. */
export function lengthPx(value: string, rootFontPx: number): number {
  const text = value.trim();
  const number = Number.parseFloat(text);
  if (!Number.isFinite(number)) return 0;
  return text.endsWith("rem") ? number * rootFontPx : number;
}
