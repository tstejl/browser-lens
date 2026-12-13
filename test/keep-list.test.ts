import { describe, expect, test } from "bun:test";
import {
  addLine,
  isKept,
  keepListLines,
  parseKeepList,
  removeLine,
  replaceLine,
  wwwVariant,
  ruleLine
} from "../src/keep-list";

describe("parseKeepList", () => {
  test("parses domain, prefix and regex rules and skips comments", () => {
    const { rules, errors } = parseKeepList(
      "# comment\n\n.Example.com\nhttps://a.test/path\nre:^https://b\\.test/\\d+$\n"
    );
    expect(errors).toEqual([]);
    expect(rules.map((rule) => rule.kind)).toEqual(["domain", "prefix", "regex"]);
    expect(rules[0]).toEqual({ kind: "domain", domain: "example.com" });
  });

  test("reports invalid regexes with their line number", () => {
    const { rules, errors } = parseKeepList("a.test\nre:(\n");
    expect(rules).toHaveLength(1);
    expect(errors[0]?.line).toBe(2);
  });
});

describe("isKept", () => {
  const { rules } = parseKeepList("example.com\nhttps://a.test/keep\nre:token=\\w+");

  test.each([
    ["https://example.com/x", true],
    ["https://sub.example.com/", true],
    ["https://notexample.com/", false],
    ["https://a.test/keep/this", true],
    ["https://a.test/other", false],
    ["https://c.test/?token=abc", true],
    ["not a url", false]
  ])("%s -> %p", (url, expected) => {
    expect(isKept(url, rules)).toBe(expected);
  });
});

describe("exact rules", () => {
  const { rules } = parseKeepList("=https://a.test/page?x=1");

  test("keep only that URL, character for character", () => {
    expect(rules).toEqual([{ kind: "exact", url: "https://a.test/page?x=1" }]);
    expect(isKept("https://a.test/page?x=1", rules)).toBe(true);
    expect(isKept("https://a.test/page?x=1&utm_source=y", rules)).toBe(false);
    expect(isKept("https://a.test/page?x=1/", rules)).toBe(false);
    expect(isKept("http://a.test/page?x=1", rules)).toBe(false);
    expect(isKept("https://A.test/page?x=1", rules)).toBe(false);
  });
});

describe("keepListLines", () => {
  test("lists rule lines with their type, value and line number", () => {
    expect(
      keepListLines("# note\nExample.com\n\nhttps://a.test/x\n=https://b.test/\r\nre:^c\nre:(")
    ).toEqual([
      { line: 2, type: "site", value: "example.com" },
      { line: 4, type: "starts-with", value: "https://a.test/x" },
      { line: 5, type: "exact", value: "https://b.test/" },
      { line: 6, type: "pattern", value: "^c" }
    ]);
  });
});

describe("ruleLine", () => {
  test.each([
    ["site", " Example.com ", "example.com"],
    ["site", ".example.com", "example.com"],
    ["site", "https://Sub.Example.com/path?q=1", "sub.example.com"],
    ["starts-with", "https://a.test/docs", "https://a.test/docs"],
    ["exact", " https://a.test/x?y=1 ", "=https://a.test/x?y=1"],
    ["pattern", "token=\\w+", "re:token=\\w+"]
  ] as const)("%s %p -> %p", (type, input, line) => {
    expect(ruleLine(type, input)).toEqual({ ok: true, line });
  });

  test.each([
    ["site", "   ", "Type something to keep."],
    ["site", "a b.com", "A site is a name like example.com."],
    ["site", "a.com/path", "A site is a name like example.com."],
    ["site", "https://", "A site is a name like example.com."],
    ["starts-with", "a.test/docs", "Use a full address, starting with https://"],
    ["exact", "a.test", "Use a full address, starting with https://"]
  ] as const)("refuses %s %p", (type, input, error) => {
    expect(ruleLine(type, input)).toEqual({ ok: false, error });
  });

  test("refuses a broken pattern with the regex error", () => {
    const result = ruleLine("pattern", "(");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("Invalid regular expression");
  });
});

describe("addLine and removeLine", () => {
  test("add appends one line and trims trailing blank lines", () => {
    expect(addLine("", "a.com")).toBe("a.com");
    expect(addLine("  \n", "a.com")).toBe("a.com");
    expect(addLine("# x\na.com\n\n", "b.com")).toBe("# x\na.com\nb.com");
  });

  test("remove drops only that line and keeps comments", () => {
    expect(removeLine("# x\na.com\nb.com", 2)).toBe("# x\nb.com");
    expect(removeLine("a.com\r\nb.com", 1)).toBe("b.com");
    expect(removeLine("a.com", 5)).toBe("a.com");
  });
});

describe("replaceLine", () => {
  test("replaces one line and keeps the rest", () => {
    expect(replaceLine("# x\na.com\nb.com", 2, "=https://a.com/")).toBe(
      "# x\n=https://a.com/\nb.com"
    );
    expect(replaceLine("a.com\r\nb.com", 2, "c.com")).toBe("a.com\nc.com");
    expect(replaceLine("a.com", 5, "c.com")).toBe("a.com");
  });
});

describe("wwwVariant", () => {
  test("adds or removes www. on http(s) addresses", () => {
    expect(wwwVariant("https://example.com/a?b=1")).toBe("https://www.example.com/a?b=1");
    expect(wwwVariant("http://www.example.com")).toBe("http://example.com");
    expect(wwwVariant("  https://www.example.com/x ")).toBe("https://example.com/x");
  });

  test("ignores anything that is not an http(s) address", () => {
    expect(wwwVariant("example.com")).toBeNull();
    expect(wwwVariant("chrome://history")).toBeNull();
  });
});
