import { Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { Expand } from "./expand";

/**
 * The action bar of a list view: navigation on the left, the selection bar on the right. It
 * sticks to the top of the window, or with the "Action bar: Bottom" setting
 * (`data-bar-position` on <html>, styled in history.css) floats at the bottom, where its rows
 * grow upward instead.
 */
export function StickyBar(props: {
  children: JSX.Element;
  /** Shown centered just outside the bar, staying with it as the page scrolls. */
  below?: JSX.Element;
  /** Shown under the bar's right end, such as the selection summary. */
  status?: JSX.Element;
  /** The search row, grown open while `searchOpen`; it sits next to the bar's main row. */
  searchRow?: JSX.Element;
  searchOpen?: boolean;
  /** A further row, such as the filters, grown open while `rowOpen`. */
  row?: JSX.Element;
  rowOpen?: boolean;
}): JSX.Element {
  return (
    <div id="sticky-bar" class="sticky-bar sticky top-0 z-10 -mx-2 -mb-2 px-2 pt-2.5 pb-4.5">
      {/* Outside the card, so what shows here never changes the bar's own layout. The side
          columns share the room equally, which keeps the middle one centered. */}
      <div class="bar-below pointer-events-none absolute inset-x-0 top-full flex items-start px-2">
        <div class="flex-1 basis-0" />
        <div class="pointer-events-auto">{props.below}</div>
        <div class="flex flex-1 basis-0 justify-end">
          <div class="pointer-events-auto">{props.status}</div>
        </div>
      </div>
      <div class="bar-card rounded-panel border border-border bg-surface shadow-sm">
        <div class="flex min-h-15 flex-wrap items-center gap-x-3 gap-y-2 py-1.5 pr-2 pl-3">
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
