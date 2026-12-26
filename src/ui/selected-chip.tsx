import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { Icon } from "./icons";

/**
 * How many rows of a day or hour are selected, shown beside its total only while part of it is
 * selected. None needs no chip, and all is said by the full checkbox.
 */
export function SelectedChip(props: {
  count: number;
  partial: boolean;
  label: string;
}): JSX.Element {
  return (
    <Show when={props.partial && props.count > 0}>
      <span
        class="selected-chip inline-flex h-6 items-center gap-1 rounded-row bg-accent-soft px-2 text-xs font-semibold text-accent tabular-nums"
        title={props.label}
      >
        <Icon name="check" size={12} />
        <span aria-hidden="true">{props.count}</span>
        <span class="sr-only">{props.label}</span>
      </span>
    </Show>
  );
}
