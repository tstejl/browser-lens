import type { Settings } from "../settings";
import { coverRadius } from "../theme-mode";
import { durationMs } from "./motion";

/** Pins the page to a theme, or lets it follow the system. */
export function applyTheme(theme: Settings["theme"]): void {
  if (theme === "system") delete document.documentElement.dataset["theme"];
  else document.documentElement.dataset["theme"] = theme;
}

/**
 * Changes the theme with the new one spreading in a circle from (x, y), the control that was
 * clicked. The same in both directions: the new theme always comes from the click. Under reduced
 * motion, or without view transitions, the theme changes at once.
 */
export function revealTheme(theme: Settings["theme"], x: number, y: number): void {
  const duration = durationMs("reveal");
  if (duration === 0 || typeof document.startViewTransition !== "function") {
    applyTheme(theme);
    return;
  }
  const transition = document.startViewTransition(() => applyTheme(theme));
  const radius = coverRadius(x, y, window.innerWidth, window.innerHeight);
  const easing = getComputedStyle(document.documentElement).getPropertyValue("--bl-ease-snap");
  transition.ready.then(
    () =>
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        {
          duration,
          easing: easing.trim() || "ease-out",
          pseudoElement: "::view-transition-new(root)"
        }
      ),
    () => undefined
  );
}

/** The center of the element an event came from, as the point the reveal grows from. */
export function centerOf(event: MouseEvent): { x: number; y: number } {
  const target = event.currentTarget;
  if (!(target instanceof Element)) return { x: event.clientX, y: event.clientY };
  const box = target.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}
