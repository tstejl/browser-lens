import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, For, Show } from "solid-js";
import { Icon } from "../ui/icons";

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
 * A row's tracking parameters, condensed to a tag and a count. Hovering or focusing it shows the
 * names; a click pins them open until Escape or a click elsewhere.
 */
export function TrackerChip(props: { params: readonly string[] }): JSX.Element {
  const [hovered, setHovered] = createSignal(false);
  const [focused, setFocused] = createSignal(false);
  const [pinned, setPinned] = createSignal(false);
  // Escape hides the names until the pointer or focus comes back.
  const [dismissed, setDismissed] = createSignal(false);
  const open = (): boolean => !dismissed() && (pinned() || hovered() || focused());
  let root: HTMLSpanElement | undefined;
  // Document listeners exist only while pinned, so a long list of rows adds none.
  createEffect(
    () => pinned(),
    (value) => onDocument(value, root, () => setPinned(false))
  );
  const label = (): string =>
    `${String(props.params.length)} tracking parameter${props.params.length === 1 ? "" : "s"}`;
  return (
    <span
      ref={(el) => (root = el)}
      class="tracker-chip relative inline-flex"
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse") return;
        setDismissed(false);
        setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
    >
      <button
        type="button"
        class={[
          "inline-flex h-5 items-center gap-1 rounded-chip border border-border px-1.5 text-xs whitespace-nowrap text-muted hover:bg-sel",
          pinned() ? "bg-sel" : ""
        ]}
        aria-label={label()}
        aria-expanded={open() ? "true" : "false"}
        onFocus={() => {
          setDismissed(false);
          setFocused(true);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          setPinned(false);
          setDismissed(true);
        }}
        onBlur={() => setFocused(false)}
        onClick={() => {
          setDismissed(false);
          setPinned((value) => !value);
        }}
      >
        <Icon name="tag" size={13} class="text-tracker" />
        {props.params.length === 1 ? "1 tracker" : `${String(props.params.length)} trackers`}
      </button>
      <Show when={open()}>
        <span
          role="tooltip"
          class="tracker-list pop-in absolute top-full left-0 z-20 mt-1 flex w-max max-w-80 flex-col gap-1 rounded-control border border-border bg-raised p-2.5 text-xs shadow-raised"
        >
          <span class="text-muted">Tracking parameters</span>
          <For each={props.params}>
            {(param) => <span class="font-mono break-all text-fg">{param}</span>}
          </For>
        </span>
      </Show>
    </span>
  );
}
