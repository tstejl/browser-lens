/** The languages the UI is translated into, as BCP 47 tags. */
export const LANGUAGES = ["en", "ja", "es", "zh-CN", "zh-TW"] as const;
export type Language = (typeof LANGUAGES)[number];

/** Each language's name in that language, so everyone can find their own in the menu. */
export const LANGUAGE_NAMES: Record<Language, string> = {
  en: "English",
  ja: "日本語",
  es: "Español",
  "zh-CN": "简体中文",
  "zh-TW": "繁體中文"
};

/** The translation for a language tag such as "es-MX", or null when there is none. */
function translationFor(tag: string): Language | null {
  const locale = new Intl.Locale(tag);
  if (locale.language === "zh") {
    // The likely script tells the two apart: Hong Kong and Macau read Traditional Chinese too.
    return locale.maximize().script === "Hant" ? "zh-TW" : "zh-CN";
  }
  return LANGUAGES.find((language) => language === locale.language) ?? null;
}

/**
 * The language to show: the one chosen in Settings, or for "system" the first of the browser's
 * preferred languages that has a translation. English when none has.
 */
export function resolveLanguage(
  setting: Language | "system",
  preferred: readonly string[]
): Language {
  if (setting !== "system") return setting;
  for (const tag of preferred) {
    const language = translationFor(tag);
    if (language !== null) return language;
  }
  return "en";
}

/**
 * The locale to write dates in: the browser's own variant of the shown language when it lists
 * one (en-GB gives "13 Dec"), otherwise the language itself.
 */
export function dateLocale(language: Language, preferred: readonly string[]): string {
  return preferred.find((tag) => translationFor(tag) === language) ?? language;
}

/**
 * Splits help text into its sentences, so each can start a new line. The browser's own
 * sentence rules handle Japanese and Chinese full stops as well as Latin ones.
 */
export function sentences(text: string, language: Language): string[] {
  const segmenter = new Intl.Segmenter(language, { granularity: "sentence" });
  return [...segmenter.segment(text)]
    .map((part) => part.segment.trim())
    .filter((part) => part !== "");
}
