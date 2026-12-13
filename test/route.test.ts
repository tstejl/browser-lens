import { expect, test } from "bun:test";
import { parseRoute, routeHash } from "../src/history/route";

test("reads the view and the History search from the hash", () => {
  expect(parseRoute("")).toEqual({ view: "history", query: "" });
  expect(parseRoute("#domains")).toEqual({ view: "domains", query: "" });
  expect(parseRoute("#keep-list")).toEqual({ view: "keep-list", query: "" });
  expect(parseRoute("#nope")).toEqual({ view: "history", query: "" });
  expect(parseRoute("#history?q=site%3Aa.com")).toEqual({ view: "history", query: "site:a.com" });
  expect(parseRoute("#domains?q=x")).toEqual({ view: "domains", query: "" });
});

test("writes a hash that reads back the same", () => {
  for (const route of [
    { view: "history", query: "" },
    { view: "history", query: "site:a.com re:x?y=1&z" },
    { view: "settings", query: "" }
  ] as const) {
    expect(parseRoute(routeHash(route))).toEqual(route);
  }
  expect(routeHash({ view: "history", query: "" })).toBe("#history");
  expect(routeHash({ view: "sessions", query: "ignored" })).toBe("#sessions");
});
