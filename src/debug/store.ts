import * as v from "valibot";
import { GLASS_DEFAULT, glassVars, parseGlass, type Glass } from "./glass";

/*
 * What the debug panel keeps between visits, in this page's localStorage: whether the panel is
 * open, and each section's values. Only debug builds read it (see BL_DEBUG).
 */

const KEY = "browser-lens-debug";

const StoreSchema = v.object({
  open: v.optional(v.fallback(v.boolean(), false), false),
  glass: v.optional(v.unknown())
});

export interface DebugState {
  readonly open: boolean;
  readonly glass: Glass;
}

export function parseDebug(text: string | null): DebugState {
  let raw: unknown;
  try {
    raw = text === null ? {} : JSON.parse(text);
  } catch {
    raw = {};
  }
  const result = v.safeParse(StoreSchema, raw);
  if (!result.success) return { open: false, glass: GLASS_DEFAULT };
  return {
    open: result.output.open,
    glass: result.output.glass === undefined ? GLASS_DEFAULT : parseGlass(result.output.glass)
  };
}

export function loadDebug(storage: Pick<Storage, "getItem">): DebugState {
  return parseDebug(storage.getItem(KEY));
}

export function saveDebug(storage: Pick<Storage, "setItem">, state: DebugState): void {
  storage.setItem(KEY, JSON.stringify(state));
}

/**
 * Applies the values to the page: the glass tokens as custom properties on <html>, overriding
 * the theme's, and an event so code that reads them once (the liquid glass filter, panel
 * placement) reads them again.
 */
export function applyDebug(
  root: { readonly style: Pick<CSSStyleDeclaration, "setProperty" | "removeProperty"> },
  events: Pick<EventTarget, "dispatchEvent">,
  state: DebugState
): void {
  // At the shipped values nothing is overridden, so the page shows theme.css as it is.
  const shipped = Object.entries(GLASS_DEFAULT).every(
    ([key, value]) => state.glass[key as keyof Glass] === value
  );
  for (const [name, value] of Object.entries(glassVars(state.glass))) {
    if (shipped) root.style.removeProperty(name);
    else root.style.setProperty(name, value);
  }
  events.dispatchEvent(new Event("bl-glass-change"));
}
