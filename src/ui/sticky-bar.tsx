import type { JSX } from "@solidjs/web";

/** The bar that stays at the top of a list view: navigation on the left, the selection bar. */
export function StickyBar(props: { children: JSX.Element }): JSX.Element {
  return (
    <div id="sticky-bar" class="sticky top-0 z-10 -mx-2 bg-bg px-2 py-2.5">
      <div class="flex min-h-15 flex-wrap items-center gap-x-3 gap-y-2 rounded-panel border border-border bg-surface py-1.5 pr-2 pl-3 shadow-sm">
        {props.children}
      </div>
    </div>
  );
}
