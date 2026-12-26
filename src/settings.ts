import * as v from "valibot";
import { DATE_PATTERNS, DEFAULT_DATE_TIME } from "./datetime";
import { LANGUAGES } from "./i18n/language";
import { parseKeepList, type KeepRule } from "./keep-list";

const SettingsSchema = v.object({
  cascadeEnabled: v.optional(v.boolean(), true),
  /** Deleting two or more entries asks for a second click. */
  askBeforeDeleting: v.optional(v.boolean(), true),
  keepList: v.optional(v.string(), ""),
  retentionEnabled: v.optional(v.boolean(), false),
  retentionRules: v.optional(v.string(), ""),
  /** "system" follows the browser's language. */
  language: v.optional(v.fallback(v.picklist(["system", ...LANGUAGES]), "system"), "system"),
  /** "system" follows the operating system's light or dark mode. */
  theme: v.optional(v.fallback(v.picklist(["system", "light", "dark"]), "system"), "system"),
  /** "compact" scales the whole page down a step: smaller text and tighter spacing. */
  density: v.optional(v.fallback(v.picklist(["normal", "compact"]), "normal"), "normal"),
  /** Where the action bar (search, filters, selection, Delete) sits in a list view. */
  barPosition: v.optional(v.fallback(v.picklist(["top", "bottom"]), "top"), "top"),
  /**
   * "fixed" gives the bar a solid backdrop of its own; "floating" lets the list scroll under a
   * glass bar.
   */
  barStyle: v.optional(v.fallback(v.picklist(["fixed", "floating"]), "fixed"), "fixed"),
  /** Solid bar and menus instead of glass, as with the system's reduced transparency setting. */
  reduceTransparency: v.optional(v.fallback(v.boolean(), false), false),
  /**
   * Debug: text weight in dark mode. "lighter" thins every weight a little, which offsets light
   * text looking bolder on a dark background; "regular" uses the same weights as light mode.
   */
  darkWeight: v.optional(v.fallback(v.picklist(["lighter", "regular"]), "lighter"), "lighter"),
  /** Date and time formats; each part falls back to "system" on its own. */
  dateTime: v.optional(
    v.fallback(
      v.object({
        time: v.optional(v.fallback(v.picklist(["system", "24", "12"]), "system"), "system"),
        date: v.optional(v.fallback(v.picklist(DATE_PATTERNS), "system"), "system"),
        weekStart: v.optional(
          v.fallback(v.picklist(["system", "monday", "sunday", "saturday"]), "system"),
          "system"
        )
      }),
      DEFAULT_DATE_TIME
    ),
    DEFAULT_DATE_TIME
  )
});

export type Settings = v.InferOutput<typeof SettingsSchema>;

export const DEFAULT_SETTINGS: Settings = {
  cascadeEnabled: true,
  askBeforeDeleting: true,
  keepList: "",
  retentionEnabled: false,
  retentionRules: "",
  language: "system",
  theme: "system",
  density: "normal",
  barPosition: "top",
  barStyle: "fixed",
  reduceTransparency: false,
  darkWeight: "lighter",
  dateTime: DEFAULT_DATE_TIME
};

export function parseSettings(value: unknown): Settings {
  const result = v.safeParse(SettingsSchema, value ?? {});
  return result.success ? result.output : DEFAULT_SETTINGS;
}

export async function loadSettings(): Promise<Settings> {
  const stored = await chrome.storage.local.get("settings");
  return parseSettings(stored["settings"]);
}

export async function saveSettings(settings: Settings): Promise<void> {
  await chrome.storage.local.set({ settings });
}

export async function loadKeepRules(): Promise<readonly KeepRule[]> {
  return parseKeepList((await loadSettings()).keepList).rules;
}

let saving: Promise<void> = Promise.resolve();

/** Waits for a save to end, whether or not it worked; the caller of that save sees its error. */
async function settled(save: Promise<unknown>): Promise<void> {
  try {
    await save;
  } catch {
    // Reported to the caller of updateSettings.
  }
}

/**
 * Saves a change to some settings, keeping the rest as stored. Changes are applied one after
 * another, so two quick changes can't overwrite each other.
 */
export function updateSettings(change: Partial<Settings>): Promise<Settings> {
  const previous = saving;
  const run = (async (): Promise<Settings> => {
    await previous;
    const next = { ...(await loadSettings()), ...change };
    await saveSettings(next);
    return next;
  })();
  saving = settled(run);
  return run;
}
