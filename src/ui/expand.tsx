import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, Show, untrack } from "solid-js";
import { durationMs } from "./motion";

/**
 * A section that grows open and shrinks shut (the `.expand` class in history.css). Its content
 * mounts closed and opens a frame later, so every open animates; on close it stays mounted
 * until the section has shrunk, then unmounts, so the next open starts fresh. Once fully open
 * it stops clipping, so a menu inside it (search help) can reach past its edge.
 */
export function Expand(props: { open: boolean; children: JSX.Element }): JSX.Element {
  const [mounted, setMounted] = createSignal(untrack(() => props.open));
  const [shown, setShown] = createSignal(untrack(() => props.open));
  const [settled, setSettled] = createSignal(untrack(() => props.open));
  createEffect(
    () => props.open,
    (open) => {
      if (!open) {
        setSettled(false);
        setShown(false);
        setTimeout(() => {
          if (!props.open) setMounted(false);
        }, durationMs("base"));
        return;
      }
      setMounted(true);
      // Two frames: the first lays the section out closed, the second starts the transition.
      requestAnimationFrame(() => requestAnimationFrame(() => setShown(props.open)));
      setTimeout(
        () => {
          if (props.open) setSettled(true);
        },
        durationMs("base") + 40
      );
    }
  );
  return (
    <Show when={mounted()}>
      <div class="expand" data-open={shown() ? "" : undefined} inert={!props.open}>
        <div class={["min-h-0", settled() ? "" : "overflow-hidden"]}>{props.children}</div>
      </div>
    </Show>
  );
}
