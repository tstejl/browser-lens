import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, Show, untrack } from "solid-js";

/**
 * A section that grows open and shrinks shut (the `.expand` class in history.css). Its content
 * mounts on first open, closed, and opens a frame later, so the first open animates as well;
 * after that it stays mounted so closing animates too.
 */
export function Expand(props: { open: boolean; children: JSX.Element }): JSX.Element {
  const [mounted, setMounted] = createSignal(untrack(() => props.open));
  const [shown, setShown] = createSignal(untrack(() => props.open));
  createEffect(
    () => props.open,
    (open) => {
      if (!open) {
        setShown(false);
        return;
      }
      setMounted(true);
      // Two frames: the first lays the section out closed, the second starts the transition.
      requestAnimationFrame(() => requestAnimationFrame(() => setShown(props.open)));
    }
  );
  return (
    <Show when={mounted()}>
      <div class="expand" data-open={shown() ? "" : undefined} inert={!shown()}>
        <div class="min-h-0 overflow-hidden">{props.children}</div>
      </div>
    </Show>
  );
}
