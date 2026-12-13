import type { JSX } from "@solidjs/web";
import { createEffect } from "solid-js";

export type CheckState = "all" | "some" | "none";

/** A checkbox that can show "some" (a dash), for select-all controls over a group. */
export function TriCheckbox(props: {
  state: CheckState;
  label: string;
  /** Hide the label visually and keep it for screen readers. */
  hideLabel?: boolean;
  disabled?: boolean;
  id?: string;
  class?: string;
  onChange: () => void;
}): JSX.Element {
  let input: HTMLInputElement | undefined;
  createEffect(
    () => props.state,
    (state) => {
      if (input !== undefined) input.indeterminate = state === "some";
    }
  );
  return (
    <label class={["inline-flex items-center gap-2.5 font-medium", props.class]}>
      <input
        ref={(el) => {
          input = el;
          el.indeterminate = props.state === "some";
        }}
        id={props.id}
        type="checkbox"
        class="size-4 accent-accent"
        checked={props.state === "all"}
        disabled={props.disabled === true}
        onChange={() => props.onChange()}
      />
      <span class={{ "sr-only": props.hideLabel === true }}>{props.label}</span>
    </label>
  );
}
