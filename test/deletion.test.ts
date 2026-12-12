import { expect, test } from "bun:test";
import type { CascadeLookups } from "../src/cascade/plan";
import { describePreview, previewDeletion } from "../src/history/deletion";
import type { StoredChain } from "../src/ledger/ledger-db";

const chain: StoredChain = {
  id: 1,
  tabId: 1,
  startedAt: 0,
  startUrl: "http://a.test/",
  committedAt: 0,
  finalUrl: "https://a.test/",
  hops: [
    { url: "http://a.test/", kind: "server", at: 0 },
    { url: "https://sso.test/", kind: "server", at: 0 }
  ],
  hopUrls: ["http://a.test/", "https://sso.test/"]
};

const lookups: CascadeLookups = {
  chainsEndingAt: (urls) => Promise.resolve(urls.includes(chain.finalUrl) ? [chain] : []),
  isFinalOfOtherChain: () => Promise.resolve(false),
  isKept: (url) => url.includes("sso"),
  hasVisibleVisits: () => Promise.resolve(false)
};

test("previews pages, removed hops and kept hops", async () => {
  const preview = await previewDeletion(["https://a.test/"], lookups, true);
  expect(preview.hops).toEqual(["http://a.test/"]);
  expect(preview.keptHops).toEqual([{ url: "https://sso.test/", reason: "keep-list" }]);
  expect(describePreview(preview)).toBe(
    "This removes 1 page and 1 hidden hop. 1 hop(s) will be kept."
  );
});

test("says when cascade delete is off", async () => {
  const preview = await previewDeletion(["https://a.test/", "https://b.test/"], lookups, false);
  expect(preview.hops).toEqual([]);
  expect(describePreview(preview)).toBe("This removes 2 pages. Cascade delete is off.");
});
