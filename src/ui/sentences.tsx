import type { JSX } from "@solidjs/web";
import { For } from "solid-js";
import { language } from "../i18n";
import { sentences } from "../i18n/language";

/**
 * Help text with each sentence on a line of its own. Lines break only between sentences or where
 * the container runs out of room, never at a fixed measure.
 */
export function Sentences(props: { text: string; class?: string }): JSX.Element {
  return (
    <p class={props.class}>
      <For each={sentences(props.text, language())}>
        {(sentence) => <span class="block">{sentence}</span>}
      </For>
    </p>
  );
}
