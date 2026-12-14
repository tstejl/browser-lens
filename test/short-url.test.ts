import { describe, expect, test } from "bun:test";
import { fitUrl, urlLineParts, urlPieces } from "../src/history/short-url";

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

describe("urlLineParts", () => {
  test("keeps short addresses whole", () => {
    expect(urlLineParts("https://shop.example.test/sale")).toEqual({
      host: "shop.example.test",
      head: "/sale",
      tail: ""
    });
    expect(urlLineParts("https://shop.example.test/")).toEqual({
      host: "shop.example.test",
      head: "",
      tail: ""
    });
  });

  test("keeps the last characters of a long address apart", () => {
    const url = "https://news.example.org/2026/12/10/story?utm_source=mail&fbclid=IwAR0abc";
    const parts = urlLineParts(url);
    expect(parts.host).toBe("news.example.org");
    expect(parts.tail).toBe("&fbclid=IwAR0abc");
    expect(`https://${parts.host}${parts.head}${parts.tail}`).toBe(url);
  });

  test("keeps up to half of a shorter path as the tail", () => {
    expect(urlLineParts("https://news.example.org/2026/12/11/digest")).toEqual({
      host: "news.example.org",
      head: "/2026/12/",
      tail: "11/digest"
    });
  });

  test("splits text that is not a URL the same way", () => {
    expect(urlLineParts("not a url")).toEqual({ host: "", head: "not a", tail: " url" });
  });
});

/** Every character one unit wide. */
function measure(text: string): number {
  return text.length;
}

describe("fitUrl", () => {
  const parts = urlLineParts(
    "https://news.example.org/2026/12/10/story?utm_source=mail&fbclid=IwAR0abc"
  );

  test("shows the whole address when it fits", () => {
    expect(fitUrl(parts, 200, measure)).toEqual({
      host: "news.example.org",
      rest: "/2026/12/10/story?utm_source=mail&fbclid=IwAR0abc"
    });
  });

  test("cuts the path's start first, keeping the host and the tail", () => {
    const fitted = fitUrl(parts, 40, measure);
    expect(fitted).toEqual({ host: "news.example.org", rest: "/2026/1\u2026&fbclid=IwAR0abc" });
    expect(measure(fitted.host + fitted.rest)).toBe(40);
  });

  test("cuts the host once no path is left", () => {
    expect(fitUrl(parts, 22, measure)).toEqual({ host: "news.\u2026", rest: "&fbclid=IwAR0abc" });
    expect(fitUrl(parts, 5, measure)).toEqual({ host: "\u2026", rest: "&fbclid=IwAR0abc" });
  });
});
