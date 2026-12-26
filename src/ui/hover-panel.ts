import { createEffect, createSignal } from "solid-js";

function onDocument(pinned: boolean, root: HTMLElement | undefined, unpin: () => void): () => void {
  if (!pinned) return () => undefined;
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === "Escape") unpin();
  };
  const onPointer = (event: PointerEvent): void => {
    if (root !== undefined && !event.composedPath().includes(root)) unpin();
  };
  document.addEventListener("keydown", onKey);
  document.addEventListener("pointerdown", onPointer);
  return () => {
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("pointerdown", onPointer);
  };
}

/**
 * A panel that opens while its button is hovered with a mouse or has keyboard focus, and stays
 * open after a click until Escape or a click elsewhere. Escape also hides it until the pointer or
 * focus comes back. Spread `root` on the element holding the button and panel, and `button` on
 * the button.
 */
export function createHoverPanel() {
  const [hovered, setHovered] = createSignal(false);
  const [focused, setFocused] = createSignal(false);
  const [pinned, setPinned] = createSignal(false);
  const [dismissed, setDismissed] = createSignal(false);
  const open = (): boolean => !dismissed() && (pinned() || hovered() || focused());
  let rootElement: HTMLElement | undefined;
  // Document listeners exist only while pinned, so many panels on a page add none.
  createEffect(
    () => pinned(),
    (value) => onDocument(value, rootElement, () => setPinned(false))
  );
  return {
    open,
    pinned,
    /** Closes it and forgets an Escape, as when its owner shows something else. */
    reset: () => {
      setPinned(false);
      setHovered(false);
      setDismissed(false);
    },
    root: {
      ref: (element: HTMLElement) => {
        rootElement = element;
      },
      onPointerEnter: (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        setDismissed(false);
        setHovered(true);
      },
      onPointerLeave: () => setHovered(false)
    },
    button: {
      onFocus: () => {
        setDismissed(false);
        setFocused(true);
      },
      onBlur: () => setFocused(false),
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key !== "Escape") return;
        setPinned(false);
        setDismissed(true);
      },
      onClick: () => {
        setDismissed(false);
        setPinned((value) => !value);
      }
    }
  };
}
