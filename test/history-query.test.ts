import { describe, expect, test } from "bun:test";
import { matches, parseQuery, toEntry, type HistoryEntry } from "../src/history/query";

const entry = (url: string, title = ""): HistoryEntry => ({
  url,
  title,
  lastVisitTime: 0,
  visitCount: 1,
  typedCount: 0
});

function search(query: string, candidate: HistoryEntry): boolean {
  const parsed = parseQuery(query);
  if (!parsed.ok) throw new Error(parsed.error);
  return matches(candidate, parsed.terms);
}

describe("history search", () => {
  test("an empty query matches everything", () => {
    expect(search("  ", entry("https://a.test/"))).toBe(true);
  });

  test("words match URL or title, case-insensitively, all required", () => {
    const page = entry("https://github.com/login", "Sign in to GitHub");
    expect(search("SIGN github", page)).toBe(true);
    expect(search("sign gitlab", page)).toBe(false);
  });

  test("site: matches the host and its subdomains only", () => {
    expect(search("site:google.com", entry("https://accounts.google.com/o"))).toBe(true);
    expect(search("site:google.com", entry("https://notgoogle.com/"))).toBe(false);
  });

  test("re: matches the URL", () => {
    expect(
      search("re:two-factor/\\w+", entry("https://github.com/sessions/two-factor/mobile"))
    ).toBe(true);
  });

  test("an invalid regex is reported", () => {
    expect(parseQuery("re:(").ok).toBe(false);
  });

  test("toEntry drops items without a URL and fills defaults", () => {
    expect(toEntry({ id: "1" })).toBeNull();
    expect(toEntry({ id: "2", url: "https://a.test/" })).toEqual({
      ...entry("https://a.test/"),
      visitCount: 0
    });
  });
});
