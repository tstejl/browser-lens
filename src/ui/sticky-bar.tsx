import { Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { Expand } from "./expand";

/** The bar that stays at the top of a list view: navigation on the left, the selection bar. */
export function StickyBar(props: {
  children: JSX.Element;
  /** Shown centered just under the bar, staying with it as the page scrolls. */
  below?: JSX.Element;
  /** A second row inside the bar, such as the filters, grown open while `rowOpen`. */
  row?: JSX.Element;
  rowOpen?: boolean;
}): JSX.Element {
  return (
    <div id="sticky-bar" class="sticky-bar sticky top-0 z-10 -mx-2 -mb-2 px-2 pt-2.5 pb-4.5">
      <Show when={props.below}>
        <div class="pointer-events-none absolute inset-x-0 top-full flex justify-center">
          <div class="pointer-events-auto">{props.below}</div>
        </div>
      </Show>
      <div class="rounded-panel border border-border bg-surface shadow-sm">
        <div class="flex min-h-15 flex-wrap items-center gap-x-3 gap-y-2 py-1.5 pr-2 pl-3">
          {props.children}
        </div>
        <Show when={props.row}>
          <Expand open={props.rowOpen === true}>
            <div class="border-t border-border pr-2 pl-3">{props.row}</div>
          </Expand>
        </Show>
      </div>
    </div>
  );
}
