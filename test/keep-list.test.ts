import { describe, expect, test } from "bun:test";
import { isKept, parseKeepList } from "../src/keep-list";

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
