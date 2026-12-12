import * as v from "valibot";
import { parseKeepList, type KeepRule } from "./keep-list";

const SettingsSchema = v.object({
  cascadeEnabled: v.optional(v.boolean(), true),
  keepList: v.optional(v.string(), "")
});

export type Settings = v.InferOutput<typeof SettingsSchema>;

export async function loadSettings(): Promise<Settings> {
  const stored = await chrome.storage.local.get("settings");
  const result = v.safeParse(SettingsSchema, stored["settings"] ?? {});
  return result.success ? result.output : { cascadeEnabled: true, keepList: "" };
}

export async function loadKeepRules(): Promise<readonly KeepRule[]> {
  return parseKeepList((await loadSettings()).keepList).rules;
}
