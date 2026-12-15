import type { Settings } from "./settings";

export type Mode = "light" | "dark";

/** The mode the page shows: the setting, or the system's when the setting is "system". */
export function shownMode(theme: Settings["theme"], systemDark: boolean): Mode {
  if (theme === "system") return systemDark ? "dark" : "light";
  return theme;
}

/** The opposite mode, which the switch by the logo turns on. */
export function otherMode(mode: Mode): Mode {
  return mode === "dark" ? "light" : "dark";
}

/** The radius a circle centered at (x, y) needs to cover a width-by-height page. */
export function coverRadius(x: number, y: number, width: number, height: number): number {
  return Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
}
