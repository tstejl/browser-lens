import type { JSX } from "@solidjs/web";
import { For } from "solid-js";
import { urlPieces } from "./short-url";

/**
 * A URL that wraps after "/", "?", "&" and the like rather than in the middle of a word. A piece
 * too long for the line still breaks, so nothing overflows. Copying gives the plain address.
 */
export function UrlText(props: { text: string; class?: string }): JSX.Element {
  return (
    <span class={["wrap-break-word", props.class ?? ""]}>
      <For each={urlPieces(props.text)}>
        {(piece) => (
          <>
            {piece}
            <wbr />
          </>
        )}
      </For>
    </span>
  );
}
