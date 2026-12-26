import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import * as v from "valibot";
import { CATALOGS } from "../src/i18n/catalogs";
import {
  dateLocale,
  LANGUAGE_NAMES,
  LANGUAGES,
  resolveLanguage,
  sentences
} from "../src/i18n/language";

/**
 * Every message of a catalog by its path, with functions called: numbers for counts, and a
 * marker for names, so a translation that drops one is caught. `n` is the count to call with.
 */
function texts(node: unknown, n: number, at = ""): Map<string, string> {
  const found = new Map<string, string>();
  if (typeof node === "string") found.set(at, node);
  else if (typeof node === "function") {
    const call = node as (...args: unknown[]) => unknown;
    for (const [key, text] of texts(call(...sampleArgs(at, n)), n, at)) found.set(key, text);
  } else if (typeof node === "object" && node !== null) {
    for (const [key, value] of Object.entries(node)) {
      for (const [inner, text] of texts(value, n, at === "" ? key : `${at}.${key}`)) {
        found.set(inner, text);
      }
    }
  }
  return found;
}

/** Messages whose arguments are not one count. */
const TEXT_ARGS =
  /range$|updated$|lastVisit$|selectGroup$|rowDelete$|loadedAt$|readFailed$|regex$|systemIs$|savedAt$|hour24$|hour12$|ruleDuplicate$|logKept\./u;

function sampleArgs(at: string, n: number): unknown[] {
  if (at === "history.hourPages") return ["«A»", n];
  if (at === "settings.ruleError") return [n, "«A»"];
  if (at === "confirm.deletePages") return [n, n];
  return TEXT_ARGS.test(at) ? ["«A»", "«B»"] : [n];
}

const placeholders = (text: string): string[] => (text.match(/«[AB]»|\d+/gu) ?? []).toSorted();

describe("catalogs", () => {
  const english = texts(CATALOGS.en, 3);

  test("cover a sensible number of messages", () => {
    expect(english.size).toBeGreaterThan(200);
  });

  for (const language of LANGUAGES) {
    test(`${language}: no message is empty, and each keeps its numbers and names`, () => {
      const translated = texts(CATALOGS[language], 3);
      expect([...translated.keys()]).toEqual([...english.keys()]);
      for (const [key, text] of translated) {
        // A rule just added is set between two texts; the first may be empty.
        if (key !== "keepList.added.before") expect([key, text.trim()]).not.toEqual([key, ""]);
        // A translation may write a number where English has a word ("2 ページ" for "two pages").
        const own = placeholders(text);
        const lost = placeholders(english.get(key) ?? "").filter((part) => !own.includes(part));
        expect([key, lost]).toEqual([key, []]);
      }
    });

    test(`${language}: follows the punctuation rules`, () => {
      for (const n of [1, 3]) {
        for (const [key, text] of texts(CATALOGS[language], n)) {
          expect([key, /[·•∙⋅…]|\.\.\./u.test(text)]).toEqual([key, false]);
        }
      }
    });
  }

  for (const language of ["ja", "zh-CN", "zh-TW"] as const) {
    test(`${language}: nothing is left in English`, () => {
      const untranslated = [...texts(CATALOGS[language], 3)]
        .filter(
          ([key, text]) =>
            !["keepList.added.before", "common.range"].includes(key) &&
            !/\p{Script=Han}|\p{Script=Katakana}|\p{Script=Hiragana}/u.test(text)
        )
        .map(([key]) => key);
      expect(untranslated).toEqual([]);
    });
  }

  test("Simplified and Traditional Chinese are not mixed", () => {
    const simplified = [...texts(CATALOGS["zh-CN"], 3).values()].join("");
    const traditional = [...texts(CATALOGS["zh-TW"], 3).values()].join("");
    expect(simplified).not.toMatch(/[網頁歷錄選擇刪規則設標籤隱個這會過]/u);
    expect(traditional).not.toMatch(/[网页历录选择删规则设标签隐个这会过]/u);
  });

  test.each([
    ["en", /^Includes /u],
    ["es", /^Incluye /u],
    ["ja", /を含む$/u],
    ["zh-CN", /^包括/u],
    ["zh-TW", /^包括/u]
  ] as const)("%s: the delete popup counts kept pages in what goes", (language, goes) => {
    const { keptPages, keptPagesWithTrackers, onKeepList } = CATALOGS[language].confirm;
    for (const line of [keptPages, keptPagesWithTrackers, onKeepList]) {
      expect(line(1)).toMatch(goes);
      expect(line(3)).toMatch(goes);
    }
  });

  test("English and Spanish have singular forms", () => {
    expect(CATALOGS.en.common.pages(1)).toBe("1 page");
    expect(CATALOGS.es.common.redirects(1)).toBe("1 redirección");
    expect(CATALOGS.es.common.redirects(2)).toBe("2 redirecciones");
    expect(CATALOGS.es.confirm.deletePages(1, 1)).toBe("¿Borrar 1 página y 1 redirección?");
  });
});

describe("resolveLanguage", () => {
  test("a chosen language wins over the browser's", () => {
    expect(resolveLanguage("ja", ["es"])).toBe("ja");
  });

  test.each([
    [["en-GB"], "en"],
    [["ja-JP", "en"], "ja"],
    [["es-419"], "es"],
    [["zh"], "zh-CN"],
    [["zh-SG"], "zh-CN"],
    [["zh-TW"], "zh-TW"],
    [["zh-HK"], "zh-TW"],
    [["zh-Hant-MO"], "zh-TW"],
    [["zh-Hans-HK"], "zh-CN"],
    [["fr-FR", "es-ES", "en"], "es"],
    [["fr-FR"], "en"],
    [[], "en"]
  ] as const)("system with %p shows %s", (preferred, language) => {
    expect(resolveLanguage("system", preferred)).toBe(language);
  });
});

test("dates use the browser's own variant of the shown language when it lists one", () => {
  expect(dateLocale("en", ["fr", "en-GB", "en-US"])).toBe("en-GB");
  expect(dateLocale("zh-TW", ["zh-HK"])).toBe("zh-HK");
  expect(dateLocale("ja", ["en-GB"])).toBe("ja");
});

test("every language has a name", () => {
  expect(Object.keys(LANGUAGE_NAMES).toSorted()).toEqual([...LANGUAGES].toSorted());
});

test("the manifest's text exists in every language", () => {
  const folder = path.join(import.meta.dir, "..", "src", "i18n", "_locales");
  const Message = v.object({ message: v.pipe(v.string(), v.minLength(1)) });
  // The Chrome Web Store refuses descriptions over 132 characters.
  const File = v.strictObject({
    description: v.object({ message: v.pipe(v.string(), v.minLength(1), v.maxLength(132)) }),
    actionTitle: Message
  });
  expect(readdirSync(folder).toSorted()).toEqual(
    LANGUAGES.map((language) => language.replace("-", "_")).toSorted()
  );
  for (const locale of readdirSync(folder)) {
    const file: unknown = JSON.parse(
      readFileSync(path.join(folder, locale, "messages.json"), "utf8")
    );
    expect(v.safeParse(File, file).success).toBe(true);
  }
});

describe("sentences", () => {
  test("splits Latin text at full stops and keeps each sentence whole", () => {
    expect(sentences("Off by default. Pages you visited are never touched.", "en")).toEqual([
      "Off by default.",
      "Pages you visited are never touched."
    ]);
  });

  test("does not split at the dot in a site name", () => {
    expect(sentences("Search site:example.com here. Then delete.", "en")).toEqual([
      "Search site:example.com here.",
      "Then delete."
    ]);
  });

  test("splits Japanese and Chinese at their full stops", () => {
    expect(sentences("通常の履歴にもあります。まとめて選択しても選ばれません。", "ja")).toEqual([
      "通常の履歴にもあります。",
      "まとめて選択しても選ばれません。"
    ]);
    expect(sentences("清理绝不会删除它们。要删除某个网页，请手动选择它。", "zh-CN")).toEqual([
      "清理绝不会删除它们。",
      "要删除某个网页，请手动选择它。"
    ]);
  });

  test("every help text in every language splits into sentences of at most 110 characters", () => {
    for (const language of LANGUAGES) {
      const messages = CATALOGS[language];
      const help = [
        messages.keepList.about,
        messages.hidden.whereHelp,
        messages.settings.cleanupRulesDetail
      ];
      for (const text of help)
        for (const sentence of sentences(text, language))
          expect(sentence.length, `${language}: ${sentence}`).toBeLessThanOrEqual(110);
    }
  });
});
