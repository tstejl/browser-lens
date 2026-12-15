import type { JSX } from "@solidjs/web";
import { createSignal, Match, Switch } from "solid-js";
import { Icon } from "../ui/icons";
import { fmt } from "./format";

/** Long enough for the turning icon to register, short enough not to feel slow. */
const MIN_BUSY_MS = 400;
/** How long "Up to date" stays before the label settles on the update time. */
const DONE_MS = 2000;

/**
 * Reloads every view from the browser and says so: the icon turns while it reads, then
 * "Up to date" for two seconds, then "Updated" with the time, or how many pages were visited
 * since.
 */
export function RefreshButton(props: {
  /** Reads the browser's history again; resolves when it has. */
  reload: () => Promise<void>;
  /** When the views last read history. */
  updatedAt: number;
  /** Pages visited since then. */
  newPages: number;
}): JSX.Element {
  const [phase, setPhase] = createSignal<"idle" | "busy" | "done">("idle");
  let settle: ReturnType<typeof setTimeout> | undefined;

  const run = async (): Promise<void> => {
    if (phase() === "busy") return;
    clearTimeout(settle);
    setPhase("busy");
    await Promise.all([
      props.reload(),
      new Promise((resolve) => {
        setTimeout(resolve, MIN_BUSY_MS);
      })
    ]);
    setPhase("done");
    settle = setTimeout(() => setPhase("idle"), DONE_MS);
  };

  return (
    <button
      type="button"
      id="refresh"
      aria-busy={phase() === "busy" ? "true" : "false"}
      class="flex min-h-11 w-full items-center gap-3 rounded-control px-2 py-1 text-left text-muted transition-colors duration-150 ease-out hover:bg-sel hover:text-fg"
      onClick={() => void run()}
    >
      <span class={["nav-tile", phase() === "done" ? "text-keep" : "text-muted"]}>
        <Switch>
          <Match when={phase() === "done"}>
            <Icon name="check" size={16} />
          </Match>
          <Match when={phase() !== "done"}>
            <Icon name="refresh" size={16} class={phase() === "busy" ? "spin" : ""} />
          </Match>
        </Switch>
      </span>
      <span class="flex flex-col leading-tight">
        <span id="refresh-label" class="text-fg">
          {phase() === "busy" ? "Refreshing" : phase() === "done" ? "Up to date" : "Refresh"}
        </span>
        <span class="text-xs text-faint">
          {phase() === "busy"
            ? "Reading history"
            : props.newPages > 0 && phase() === "idle"
              ? `${String(props.newPages)} new ${props.newPages === 1 ? "page" : "pages"}`
              : `Updated ${fmt().time(props.updatedAt)}`}
        </span>
      </span>
    </button>
  );
}
