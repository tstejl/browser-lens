import type { JSX } from "@solidjs/web";
import { createSignal, Show } from "solid-js";
import { durationMs } from "./motion";

interface Toast {
  readonly title: string;
  readonly detail?: string;
  /** Bumped for every toast, so a new one restarts the check and the timer. */
  readonly id: number;
}

const SHOWN_MS = 3000;
const [toast, setToast] = createSignal<Toast | null>(null);
const [open, setOpen] = createSignal(false);
let hideTimer: ReturnType<typeof setTimeout> | undefined;
let removeTimer: ReturnType<typeof setTimeout> | undefined;
let counter = 0;

/**
 * Says a deletion is done: a small toast slides up from the bottom for three seconds. A second
 * toast replaces the first in place and restarts the timer.
 */
export function showToast(title: string, detail?: string): void {
  clearTimeout(hideTimer);
  clearTimeout(removeTimer);
  counter += 1;
  setToast(detail === undefined ? { title, id: counter } : { title, detail, id: counter });
  // Two frames: the first lays the toast out below the window, the second slides it in.
  requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)));
  hideTimer = setTimeout(() => {
    setOpen(false);
    removeTimer = setTimeout(() => setToast(null), durationMs("slow"));
  }, SHOWN_MS);
}

/** Where toasts appear. Mounted once, centered under the content, right of the 16rem sidebar. */
export function Toaster(): JSX.Element {
  return (
    <div class="toast-host pointer-events-none fixed right-0 bottom-6 left-64 z-40 flex justify-center">
      <Show when={toast()} keyed>
        {(item) => (
          <div
            id="toast"
            role="status"
            class="toast pointer-events-auto flex items-center gap-2.5 rounded-row bg-fg py-2.5 pr-4 pl-3 text-bg shadow-raised"
            data-open={open() ? "" : undefined}
          >
            <span class="inline-flex size-5.5 items-center justify-center rounded-full bg-keep">
              <svg viewBox="0 0 24 24" class="size-3.5" fill="none" aria-hidden="true">
                <path class="toast-check" d="m5 12 5 5 9-10" pathLength="1" />
              </svg>
            </span>
            <span>
              <span class="font-semibold">{item.title}</span>
              <Show when={item.detail}>
                {(detail) => <span class="opacity-75"> {detail()}</span>}
              </Show>
            </span>
          </div>
        )}
      </Show>
    </div>
  );
}
