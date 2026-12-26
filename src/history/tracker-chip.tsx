import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import { t } from "../i18n";
import { createHoverPanel } from "../ui/hover-panel";
import { Icon } from "../ui/icons";

/**
 * A row's tracking parameters, condensed to a tag and a count. Hovering or focusing it shows the
 * names; a click pins them open until Escape or a click elsewhere.
 */
export function TrackerChip(props: { params: readonly string[] }): JSX.Element {
  const panel = createHoverPanel();
  return (
    <span
      ref={panel.root.ref}
      class="tracker-chip relative inline-flex"
      onPointerEnter={panel.root.onPointerEnter}
      onPointerLeave={panel.root.onPointerLeave}
    >
      <button
        type="button"
        class={[
          "inline-flex h-5 items-center gap-1 rounded-chip border border-border px-2 text-xs whitespace-nowrap text-muted hover:bg-sel",
          panel.pinned() ? "bg-sel" : ""
        ]}
        aria-label={t().history.trackingParameterCount(props.params.length)}
        aria-expanded={panel.open() ? "true" : "false"}
        onFocus={panel.button.onFocus}
        onKeyDown={panel.button.onKeyDown}
        onBlur={panel.button.onBlur}
        onClick={panel.button.onClick}
      >
        <Icon name="tag" size={12} class="text-tracker" />
        {t().history.trackerCount(props.params.length)}
      </button>
      <Show when={panel.open()}>
        <span
          role="tooltip"
          class="tracker-list pop-in absolute top-full left-0 z-20 mt-1 flex w-max max-w-80 flex-col gap-1 rounded-control border border-border bg-raised p-2 text-xs shadow-raised"
        >
          <span class="text-muted">{t().history.trackingParameters}</span>
          <For each={props.params}>
            {(param) => <span class="font-mono break-all text-fg">{param}</span>}
          </For>
        </span>
      </Show>
    </span>
  );
}
