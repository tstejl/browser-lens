import { describe, expect, test } from "bun:test";
import { urlPieces } from "../src/history/short-url";

describe("urlPieces", () => {
  test("splits after separators and joins back to the text", () => {
    expect(urlPieces("/guide/redirects?a=1&b=2#top")).toEqual([
      "/",
      "guide/",
      "redirects?",
      "a=",
      "1&",
      "b=",
      "2#",
      "top"
    ]);
    expect(urlPieces("docs.example.com")).toEqual(["docs.", "example.", "com"]);
    expect(urlPieces("")).toEqual([]);
    const text = "https://a.example/x//y?z";
    expect(urlPieces(text).join("")).toBe(text);
  });
});
