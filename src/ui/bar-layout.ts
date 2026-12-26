/** Where the action bar sits, and whether the list scrolls under it (Settings > Appearance). */
export interface BarLayout {
  readonly barPosition: "top" | "bottom";
  readonly barStyle: "fixed" | "floating";
}

let save: ((change: Partial<BarLayout>) => void) | undefined;

/** The app passes the function that stores a change, so the bar can change its own layout. */
export function provideBarLayout(store: (change: Partial<BarLayout>) => void): void {
  save = store;
}

export function changeBarLayout(change: Partial<BarLayout>): void {
  save?.(change);
}

/** A dropped bar goes to the nearer end of the window. */
export function snapPosition(pointerY: number, windowHeight: number): BarLayout["barPosition"] {
  return pointerY < windowHeight / 2 ? "top" : "bottom";
}

export function otherStyle(style: BarLayout["barStyle"]): BarLayout["barStyle"] {
  return style === "fixed" ? "floating" : "fixed";
}

/** The layout shown now, as the app wrote it on <html>. */
export function shownLayout(dataset: DOMStringMap): BarLayout {
  return {
    barPosition: dataset["barPosition"] === "bottom" ? "bottom" : "top",
    barStyle: dataset["barStyle"] === "floating" ? "floating" : "fixed"
  };
}
