import { expect, test } from "bun:test";
import { EMPTY_TAB_STATE } from "../src/ledger/chain-tracker";
import { parseTabState } from "../src/ledger/tab-state-schema";

test("parses a valid stored state", () => {
  const stored = {
    chain: {
      startedAt: 1,
      startUrl: "https://a.test/",
      hops: [{ url: "https://a.test/", kind: "server" as const, at: 2 }]
    },
    lastCommittedUrl: null
  };
  expect(parseTabState(stored)).toEqual(stored);
});

test("falls back to an empty state for malformed data", () => {
  expect(parseTabState(undefined)).toEqual(EMPTY_TAB_STATE);
  expect(parseTabState({ chain: { hops: "nope" } })).toEqual(EMPTY_TAB_STATE);
});
