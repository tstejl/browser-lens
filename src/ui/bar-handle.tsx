import { Portal, type JSX } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import { t } from "../i18n";
import {
  changeBarLayout,
  otherStyle,
  shownLayout,
  snapPosition,
  type BarLayout
} from "./bar-layout";
import { Icon } from "./icons";

/** A press that moves less than this is a click, not a drag. */
const DRAG_START = 4;

interface Drag {
  readonly pointer: number;
  readonly startY: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
  moved: boolean;
}

function bar(handle: HTMLElement): HTMLElement | null {
  return handle.closest("#sticky-bar");
}

function layout(): BarLayout {
  return shownLayout(document.documentElement.dataset);
}

/**
 * The grip at the start of the action bar. Dragging it moves the bar, which snaps to the nearer
 * end of the window when dropped, with both ends outlined while it moves; a double-click switches
 * between fixed and floating. From the keyboard, the up and down arrows move the bar and Enter
 * switches the style. Each change is the same setting as in Settings > Appearance.
 */
export function BarHandle(): JSX.Element {
  let drag: Drag | undefined;
  const [target, setTarget] = createSignal<BarLayout["barPosition"] | undefined>();
  const [frame, setFrame] = createSignal({ left: 0, width: 0, height: 0 });

  const end = (handle: HTMLElement, event: PointerEvent): void => {
    const wrapper = bar(handle);
    if (wrapper !== null) wrapper.style.translate = "";
    if (drag?.moved === true) {
      const position = snapPosition(event.clientY, window.innerHeight);
      if (position !== layout().barPosition) changeBarLayout({ barPosition: position });
    }
    drag = undefined;
    setTarget(undefined);
    document.documentElement.removeAttribute("data-bar-dragging");
  };

  return (
    <>
      <button
        type="button"
        id="bar-handle"
        class="-ml-1 inline-flex h-9 w-5 shrink-0 cursor-grab touch-none items-center justify-center rounded-control text-faint hover:text-muted active:cursor-grabbing"
        aria-label={t().bar.move}
        aria-description={t().bar.moveHint}
        title={t().bar.moveHint}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          const card = event.currentTarget.closest(".bar-card")?.getBoundingClientRect();
          if (card === undefined) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag = {
            pointer: event.pointerId,
            startY: event.clientY,
            left: card.left,
            width: card.width,
            height: card.height,
            moved: false
          };
        }}
        onPointerMove={(event) => {
          if (drag === undefined || drag.pointer !== event.pointerId) return;
          const dy = event.clientY - drag.startY;
          if (!drag.moved && Math.abs(dy) < DRAG_START) return;
          if (!drag.moved) {
            drag.moved = true;
            setFrame({ left: drag.left, width: drag.width, height: drag.height });
            document.documentElement.dataset["barDragging"] = "";
          }
          const wrapper = bar(event.currentTarget);
          if (wrapper !== null) wrapper.style.translate = `0 ${dy}px`;
          setTarget(snapPosition(event.clientY, window.innerHeight));
        }}
        onPointerUp={(event) => end(event.currentTarget, event)}
        onPointerCancel={(event) => end(event.currentTarget, event)}
        onDblClick={() => changeBarLayout({ barStyle: otherStyle(layout().barStyle) })}
        onClick={(event) => {
          // A keyboard press (Enter or Space) has no pointer position; a mouse click does nothing.
          if (event.detail === 0) changeBarLayout({ barStyle: otherStyle(layout().barStyle) });
        }}
        onKeyDown={(event) => {
          const position =
            event.key === "ArrowUp" ? "top" : event.key === "ArrowDown" ? "bottom" : undefined;
          if (position === undefined) return;
          event.preventDefault();
          if (position !== layout().barPosition) changeBarLayout({ barPosition: position });
        }}
      >
        <Icon name="grip" size={16} />
      </button>
      {/* Where a dropped bar can land, the nearer one marked. In <body>, because the bar that
          moves is translated, and a translated ancestor would carry fixed outlines with it. */}
      <Show when={target()}>
        {(near) => (
          <Portal mount={document.body}>
            <For each={["top", "bottom"] as const}>
              {(place) => (
                <div
                  class={`bar-drop pointer-events-none fixed z-40 rounded-panel border-2 border-dashed ${
                    near() === place ? "border-accent bg-accent-soft" : "border-border"
                  }`}
                  data-end={place}
                  style={{
                    left: `${frame().left}px`,
                    width: `${frame().width}px`,
                    height: `${frame().height}px`
                  }}
                />
              )}
            </For>
          </Portal>
        )}
      </Show>
    </>
  );
}
