import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, Show, untrack } from "solid-js";

/**
 * A section that grows open and shrinks shut (the `.expand` class in history.css). Its content
 * mounts closed and opens a frame later, so every open animates; on close it stays mounted
 * until the section has shrunk, then unmounts, so the next open starts fresh.
 */
export function Expand(props: { open: boolean; children: JSX.Element }): JSX.Element {
  const [mounted, setMounted] = createSignal(untrack(() => props.open));
  const [shown, setShown] = createSignal(untrack(() => props.open));
  createEffect(
    () => props.open,
    (open) => {
      if (!open) {
        setShown(false);
        const duration = Number.parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue("--bl-duration-base")
        );
        setTimeout(
          () => {
            if (!props.open) setMounted(false);
          },
          Number.isFinite(duration) ? duration : 0
        );
        return;
      }
      setMounted(true);
      // Two frames: the first lays the section out closed, the second starts the transition.
      requestAnimationFrame(() => requestAnimationFrame(() => setShown(props.open)));
    }
  );
  return (
    <Show when={mounted()}>
      <div class="expand" data-open={shown() ? "" : undefined} inert={!props.open}>
        <div class="min-h-0 overflow-hidden">{props.children}</div>
      </div>
    </Show>
  );
}
