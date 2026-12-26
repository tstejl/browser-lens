import type { JSX } from "@solidjs/web";
import { createEffect, For, Show } from "solid-js";
import { t } from "../i18n";
import { createHoverPanel } from "./hover-panel";
import { Icon } from "./icons";

/**
 * The first row of every view: its name, and an info button whose panel holds the view's help
 * as short points. The row is `h-head` tall, so it shares a middle with the sidebar header.
 * `children` sit at the row's far end (Settings puts its save status there).
 */
export function PageHeader(props: {
  title: string;
  points?: readonly string[] | undefined;
  children?: JSX.Element;
}): JSX.Element {
  const panel = createHoverPanel();
  // The header stays when the view changes; a panel pinned on one view must not open on the next.
  createEffect(
    () => props.title,
    () => panel.reset()
  );
  return (
    <div id="page-header" class="flex h-head items-center gap-1 px-1">
      <h1 class="text-2xl font-semibold">{props.title}</h1>
      <Show when={props.points}>
        {(points) => (
          <span
            ref={panel.root.ref}
            class="relative inline-flex"
            onPointerEnter={panel.root.onPointerEnter}
            onPointerLeave={panel.root.onPointerLeave}
          >
            <button
              type="button"
              id="page-info"
              class={[
                "inline-flex size-head items-center justify-center rounded-control text-faint transition-colors duration-150 ease-out hover:bg-sel hover:text-fg",
                { "bg-sel text-fg": panel.open() }
              ]}
              aria-label={t().nav.about(props.title)}
              aria-expanded={panel.open() ? "true" : "false"}
              aria-controls="page-info-panel"
              onFocus={panel.button.onFocus}
              onBlur={panel.button.onBlur}
              onKeyDown={panel.button.onKeyDown}
              onClick={panel.button.onClick}
            >
              <Icon name="info" size={20} />
            </button>
            <Show when={panel.open()}>
              <div
                id="page-info-panel"
                role="tooltip"
                class="info-panel pop-in absolute top-full left-0 z-30 mt-2 flex w-max max-w-96 flex-col gap-2 rounded-row border border-border bg-raised p-4 shadow-raised"
              >
                <span class="font-semibold">{props.title}</span>
                <ul class="flex flex-col gap-2">
                  <For each={points()}>
                    {(point) => (
                      <li class="flex gap-3">
                        <span class="info-dot mt-2 size-1 shrink-0 rounded-full bg-accent" />
                        <span>{point}</span>
                      </li>
                    )}
                  </For>
                </ul>
              </div>
            </Show>
          </span>
        )}
      </Show>
      <Show when={props.children}>
        <span class="ml-auto">{props.children}</span>
      </Show>
    </div>
  );
}
