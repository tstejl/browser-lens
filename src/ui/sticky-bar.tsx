import { onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { BarHandle } from "./bar-handle";
import { Expand } from "./expand";
import { liquidGlass } from "./liquid-glass";

/**
 * The action bar of a list view: navigation on the left, the selection bar on the right. It
 * sticks to the top of the window, or with the "Action bar: Bottom" setting
 * (`data-bar-position` on <html>, styled in history.css) floats at the bottom, where its rows
 * grow upward instead. With "Action bar style: Floating" (`data-bar-style`) the list scrolls
 * under it and the card turns to liquid glass.
 */
export function StickyBar(props: {
  children: JSX.Element;
  /** Shown centered just outside the bar, staying with it as the page scrolls. */
  below?: JSX.Element;
  /** The search row, grown open while `searchOpen`; it sits next to the bar's main row. */
  searchRow?: JSX.Element;
  searchOpen?: boolean;
  /** A further row, such as the filters, grown open while `rowOpen`. */
  row?: JSX.Element;
  rowOpen?: boolean;
}): JSX.Element {
  let card: HTMLDivElement | undefined;
  onSettled(() => (card === undefined ? undefined : liquidGlass(card)));
  return (
    <div id="sticky-bar" class="sticky-bar sticky top-0 z-10 -mx-2 -mt-2 -mb-2 px-2 pt-2 pb-4">
      {/* Outside the card, so what shows here never changes the bar's own layout. */}
      <Show when={props.below}>
        <div class="bar-below pointer-events-none absolute inset-x-0 top-full flex justify-center">
          <div class="pointer-events-auto">{props.below}</div>
        </div>
      </Show>
      <div
        class="bar-card rounded-panel border border-border bg-surface shadow-sm"
        ref={(el) => (card = el)}
      >
        <div class="flex min-h-15 flex-wrap items-center gap-x-3 gap-y-2 py-2 pr-2 pl-3">
          <BarHandle />
          {props.children}
        </div>
        <Show when={props.searchRow}>
          <Expand open={props.searchOpen === true}>
            <div class="bar-row pr-2 pl-3">{props.searchRow}</div>
          </Expand>
        </Show>
        <Show when={props.row}>
          <Expand open={props.rowOpen === true}>
            <div class="bar-row pr-2 pl-3">{props.row}</div>
          </Expand>
        </Show>
      </div>
    </div>
  );
}
