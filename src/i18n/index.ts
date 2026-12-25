import { createSignal } from "solid-js";
import { CATALOGS } from "./catalogs";
import type { Messages } from "./en";
import { resolveLanguage, type Language } from "./language";

const [language, setShown] = createSignal<Language>("en");

/** The messages in the shown language. Reading it in JSX keeps the text up to date. */
export function t(): Messages {
  return CATALOGS[language()];
}

/**
 * Shows the UI in the language of the setting. The page's `lang` follows, which also makes the
 * browser pick Japanese or Chinese glyph shapes for the characters those languages share.
 */
export function showLanguage(setting: Language | "system"): void {
  const next = resolveLanguage(setting, navigator.languages);
  setShown(next);
  document.documentElement.lang = next;
  document.title = CATALOGS[next].pageTitle;
}

export { language };
