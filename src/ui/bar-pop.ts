import { liquidGlass } from "./liquid-glass";
import { lengthPx, popOffset } from "./pop-offset";

/**
 * Places a panel (calendar, Delete confirmation) from the bar's edge and gives it the bar's
 * liquid glass. Call it from the panel's ref; it follows the bar and the panel as they resize,
 * and stops once the panel is gone.
 */
export function placeBarPop(panel: HTMLElement): void {
  let stop: (() => void) | undefined;
  const place = (): void => {
    const card = panel.closest(".bar-card");
    const parent = panel.offsetParent;
    if (card === null || parent === null) return;
    const root = document.documentElement;
    const styles = getComputedStyle(root);
    const gap = lengthPx(
      styles.getPropertyValue("--bl-pop-gap"),
      Number.parseFloat(styles.fontSize)
    );
    const position = root.dataset["barPosition"] === "bottom" ? "bottom" : "top";
    const offset = popOffset(
      card.getBoundingClientRect(),
      parent.getBoundingClientRect(),
      position,
      gap
    );
    panel.style.margin = "0";
    panel.style.top = "top" in offset ? `${offset.top}px` : "auto";
    panel.style.bottom = "bottom" in offset ? `${offset.bottom}px` : "auto";
  };
  const observer = new ResizeObserver(() => {
    if (!panel.isConnected) {
      observer.disconnect();
      window.removeEventListener("bl-glass-change", place);
      stop?.();
      return;
    }
    stop ??= liquidGlass(panel);
    place();
  });
  // The ref runs before the panel is attached; measure once it is laid out.
  requestAnimationFrame(() => {
    if (!panel.isConnected) return;
    const card = panel.closest(".bar-card");
    observer.observe(panel);
    if (card !== null) observer.observe(card);
    window.addEventListener("bl-glass-change", place);
  });
}
