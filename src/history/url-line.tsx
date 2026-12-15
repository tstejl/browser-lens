import type { JSX } from "@solidjs/web";
import { createMemo, createSignal } from "solid-js";
import { fitUrl, urlLineParts } from "./short-url";

const updates = new WeakMap<Element, () => void>();
let observer: ResizeObserver | undefined;
let context: CanvasRenderingContext2D | null | undefined;

/** Before the line is laid out, any measure will do: the first resize measures again. */
function countCharacters(text: string): number {
  return text.length;
}

/** Measures text in the font an element uses. Falls back to counting characters. */
function measurer(element: Element): (text: string) => number {
  context ??= document.createElement("canvas").getContext("2d");
  const ctx = context;
  if (ctx === null) return (text) => text.length * 7;
  const font = getComputedStyle(element).font;
  return (text) => {
    ctx.font = font;
    return ctx.measureText(text).width;
  };
}

/**
 * A web address on exactly one line. When it does not fit, it shortens in the middle with
 * one ellipsis: the path's start gives way first, then the host, and the last characters stay.
 * The full address shows on hover.
 */
export function UrlLine(props: {
  url: string;
  /** The row's main line, as when the address is all a row has: larger, host in full text colour. */
  primary?: boolean;
}): JSX.Element {
  const parts = createMemo(() => urlLineParts(props.url));
  // Bumped on every resize and once the web font has loaded; the memo then measures again.
  const [layout, setLayout] = createSignal(0);
  let width = Number.POSITIVE_INFINITY;
  let measure = countCharacters;
  const shown = createMemo(() => {
    layout();
    return fitUrl(parts(), width, measure);
  });
  const watch = (element: HTMLElement): void => {
    const update = (): void => {
      measure = measurer(element);
      width = element.clientWidth;
      setLayout((value) => value + 1);
    };
    updates.set(element, update);
    observer ??= new ResizeObserver((items) => {
      for (const item of items) updates.get(item.target)?.();
    });
    observer.observe(element);
    // Widths change once the web font has loaded.
    document.fonts.ready.then(update, () => undefined);
  };
  return (
    <div
      ref={watch}
      class={[
        "url-line overflow-hidden whitespace-nowrap",
        props.primary === true ? "text-sm" : "text-xs"
      ]}
      title={props.url}
    >
      <span class={props.primary === true ? "font-medium text-fg" : "text-muted"}>
        {shown().host}
      </span>
      <span class={props.primary === true ? "text-muted" : "text-faint"}>{shown().rest}</span>
    </div>
  );
}
