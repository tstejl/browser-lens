import * as v from "valibot";
import { parseKeepList, type KeepRule } from "./keep-list";

const SettingsSchema = v.object({
  cascadeEnabled: v.optional(v.boolean(), true),
  /** Deleting two or more entries asks for a second click. */
  askBeforeDeleting: v.optional(v.boolean(), true),
  keepList: v.optional(v.string(), ""),
  retentionEnabled: v.optional(v.boolean(), false),
  retentionRules: v.optional(v.string(), "")
});

export type Settings = v.InferOutput<typeof SettingsSchema>;

export const DEFAULT_SETTINGS: Settings = {
  cascadeEnabled: true,
  askBeforeDeleting: true,
  keepList: "",
  retentionEnabled: false,
  retentionRules: ""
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
