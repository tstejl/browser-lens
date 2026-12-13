import * as v from "valibot";
import { parseKeepList, type KeepRule } from "./keep-list";

const SettingsSchema = v.object({
  cascadeEnabled: v.optional(v.boolean(), true),
  /** Deleting two or more entries asks for a second click. */
  askBeforeDeleting: v.optional(v.boolean(), true),
  keepList: v.optional(v.string(), ""),
  retentionEnabled: v.optional(v.boolean(), false),
  retentionRules: v.optional(v.string(), ""),
  /** "system" follows the operating system's light or dark mode. */
  theme: v.optional(v.fallback(v.picklist(["system", "light", "dark"]), "system"), "system")
});

export type Settings = v.InferOutput<typeof SettingsSchema>;

export const DEFAULT_SETTINGS: Settings = {
  cascadeEnabled: true,
  askBeforeDeleting: true,
  keepList: "",
  retentionEnabled: false,
  retentionRules: "",
  theme: "system"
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

/** Saves a change to some settings, keeping the rest as stored. */
export async function updateSettings(change: Partial<Settings>): Promise<Settings> {
  const next = { ...(await loadSettings()), ...change };
  await saveSettings(next);
  return next;
}
