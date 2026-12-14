import { describe, expect, test } from "bun:test";
import { replaceLastToken, searchHelp, siteCounts } from "../src/history/search-help";

const sites = siteCounts([
  "https://github.com/a",
  "https://www.github.com/b",
  "https://gitlab.com/c",
  "https://news.example.org/",
  "chrome://history/",
  "not a url"
]);

describe("searchHelp", () => {
  test("an empty search shows the ways to search", () => {
    expect(searchHelp("", sites)).toEqual({ kind: "syntax" });
    expect(searchHelp("   ", sites)).toEqual({ kind: "syntax" });
  });

  test("site: suggests nothing once it names the only match exactly", () => {
    expect(searchHelp("site:news.example.org", sites)).toBeNull();
  });

  test("site: suggests matching sites, most pages first", () => {
    expect(searchHelp("site:git", sites)).toEqual({
      kind: "sites",
      sites: [
        { host: "github.com", pages: 2 },
        { host: "gitlab.com", pages: 1 }
      ]
    });
    expect(searchHelp("docs site:NEWS", sites)).toEqual({
      kind: "sites",
      sites: [{ host: "news.example.org", pages: 1 }]
    });
    expect(searchHelp("site:nothing", sites)).toBeNull();
  });

  test("re: names the flavour, or the error", () => {
    expect(searchHelp("re:token=", sites)).toEqual({ kind: "regex", error: null });
    const broken = searchHelp("re:(", sites);
    expect(broken?.kind).toBe("regex");
    expect(broken !== null && broken.kind === "regex" && broken.error !== null).toBe(true);
  });

  test("plain words need no help", () => {
    expect(searchHelp("invoice", sites)).toBeNull();
    expect(searchHelp("site:github.com ", sites)).toBeNull();
  });
});

test("replaceLastToken swaps only the word being typed", () => {
  expect(replaceLastToken("docs site:gi", "site:github.com")).toBe("docs site:github.com");
  expect(replaceLastToken("", "site:")).toBe("site:");
});

test("siteCounts folds www. and skips addresses without a host", () => {
  expect(sites).toContainEqual({ host: "github.com", pages: 2 });
  expect(sites.some((site) => site.host === "")).toBe(false);
});
