import type { JSX } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import { t } from "../i18n";
import { GLASS_DEFAULT, GLASS_PRESETS, lowestContrast, type Glass } from "./glass";
import { applyDebug, loadDebug, saveDebug, type DebugState } from "./store";

/*
 * The debug panel: a floating panel, kept open across views, for tuning looks and trying out
 * features on the real pages. Only debug builds have it (`bun run build`; `bun run build:release`
 * leaves it out). Each experiment is a section; add one to SECTIONS.
 */

// Made on first use rather than at import, so a release build, which never calls into this
// module, drops all of it.
let store: ReturnType<typeof createSignal<DebugState>> | undefined;

function state(): DebugState {
  store ??= createSignal<DebugState>(loadDebug(localStorage));
  return store[0]();
}

function setState(next: DebugState): void {
  store ??= createSignal<DebugState>(next);
  store[1](next);
}

function update(next: DebugState): void {
  setState(next);
  saveDebug(localStorage, next);
  applyDebug(document.documentElement, window, next);
}

/** Applies the stored values once, at startup. */
export function startDebug(): void {
  applyDebug(document.documentElement, window, state());
}

export function debugOpen(): boolean {
  return state().open;
}

export function setDebugOpen(open: boolean): void {
  update({ ...state(), open });
}

interface Section {
  readonly id: string;
  readonly title: () => string;
  readonly view: () => JSX.Element;
}

const SECTIONS: readonly Section[] = [
  { id: "glass", title: () => t().debug.glass, view: () => <GlassSection /> }
];

export function DebugPanel(): JSX.Element {
  return (
    <Show when={state().open}>
      <section
        id="debug-panel"
        aria-label={t().debug.panel}
        class="debug-panel fixed right-4 z-50 flex w-80 flex-col overflow-hidden rounded-panel border border-border bg-raised text-sm shadow-raised"
      >
        <header class="flex items-center gap-2 border-b border-border py-2 pr-2 pl-4">
          <h2 class="flex-1 font-semibold">{t().debug.panel}</h2>
          <button
            type="button"
            id="debug-close"
            class="h-8 rounded-control border border-border px-3 hover:bg-sel"
            onClick={() => setDebugOpen(false)}
          >
            {t().debug.close}
          </button>
        </header>
        <div class="flex min-h-0 flex-col gap-4 overflow-y-auto p-4">
          <For each={SECTIONS}>
            {(section) => (
              <section id={`debug-${section.id}`} class="flex flex-col gap-3">
                <h3 class="font-semibold">{section.title()}</h3>
                {section.view()}
              </section>
            )}
          </For>
        </div>
      </section>
    </Show>
  );
}

type Rgb = readonly [number, number, number];

/** A token's resolved color in light or dark, read from a hidden probe element. */
function tokenColors(names: readonly string[], mode: "light" | "dark"): Rgb[] {
  const probe = document.createElement("span");
  probe.style.colorScheme = mode;
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  document.body.append(probe);
  const colors = names.map((name): Rgb => {
    probe.style.color = `var(--bl-${name})`;
    const parts = getComputedStyle(probe).color.match(/[\d.]+/gu) ?? [];
    const [r = 0, g = 0, b = 0] = parts.map((part) => Number.parseFloat(part));
    return [r, g, b];
  });
  probe.remove();
  return colors;
}

const TEXT = ["fg", "muted", "danger"];
const SURFACES = ["bg", "surface", "sel", "line"];

type GlassKey = Exclude<keyof Glass, never>;

const SLIDERS: readonly { key: GlassKey; min: number; max: number; unit: string }[] = [
  { key: "fillLight", min: 0, max: 100, unit: "%" },
  { key: "fillDark", min: 0, max: 100, unit: "%" },
  { key: "blur", min: 0, max: 48, unit: "px" },
  { key: "saturate", min: 100, max: 300, unit: "%" },
  { key: "bend", min: 0, max: 80, unit: "px" },
  { key: "rimLight", min: 0, max: 100, unit: "%" },
  { key: "rimDark", min: 0, max: 100, unit: "%" },
  { key: "controlLight", min: 0, max: 100, unit: "%" },
  { key: "controlDark", min: 0, max: 100, unit: "%" },
  { key: "shadow", min: 0, max: 200, unit: "%" },
  { key: "gap", min: 0, max: 24, unit: "px" },
  { key: "reach", min: 0, max: 500, unit: "%" }
];

function glass(): Glass {
  return state().glass;
}

function setGlass(change: Partial<Glass>): void {
  update({ ...state(), glass: { ...glass(), ...change } });
}

function lowest(mode: "light" | "dark"): string {
  return lowestContrast(glass(), mode, {
    text: tokenColors(TEXT, mode),
    surfaces: tokenColors(SURFACES, mode)
  }).toFixed(1);
}

function GlassSection(): JSX.Element {
  const [copied, setCopied] = createSignal(false);
  const copy = async (): Promise<void> => {
    await navigator.clipboard.writeText(JSON.stringify(glass()));
    setCopied(true);
  };
  return (
    <>
      <p class="text-muted">{t().debug.glassNote}</p>
      <div class="flex flex-wrap gap-1">
        <For each={["thin", "middle", "thick"] as const}>
          {(preset) => (
            <button
              type="button"
              id={`glass-preset-${preset}`}
              class="h-8 rounded-control border border-border px-3 hover:bg-sel"
              onClick={() => setGlass(GLASS_PRESETS[preset])}
            >
              {t().debug.presets[preset]}
            </button>
          )}
        </For>
      </div>
      <For each={SLIDERS}>
        {(slider) => (
          <label class="flex flex-col gap-1">
            <span class="flex justify-between">
              <span>{t().debug.glassValues[slider.key]}</span>
              <span class="text-muted tabular-nums">{`${glass()[slider.key]}${slider.unit}`}</span>
            </span>
            <input
              type="range"
              id={`glass-${slider.key}`}
              class="accent-accent"
              min={slider.min}
              max={slider.max}
              step={1}
              value={glass()[slider.key]}
              onInput={(event) => {
                setCopied(false);
                setGlass({ [slider.key]: Number(event.currentTarget.value) });
              }}
            />
          </label>
        )}
      </For>
      <p id="glass-contrast" class="text-muted">
        {t().debug.lowestContrast(lowest("light"), lowest("dark"))}
      </p>
      <div class="flex flex-wrap gap-1">
        <button
          type="button"
          id="glass-copy"
          class="h-8 rounded-control border border-border px-3 hover:bg-sel"
          onClick={() => void copy()}
        >
          {copied() ? t().debug.copied : t().debug.copy}
        </button>
        <button
          type="button"
          id="glass-reset"
          class="h-8 rounded-control border border-border px-3 hover:bg-sel"
          onClick={() => setGlass(GLASS_DEFAULT)}
        >
          {t().debug.reset}
        </button>
      </div>
    </>
  );
}
