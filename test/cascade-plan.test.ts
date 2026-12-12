import { expect, test } from "bun:test";
import { planCascade, type CascadeLookups } from "../src/cascade/plan";
import type { StoredChain } from "../src/ledger/ledger-db";

function chain(id: number, finalUrl: string, hopUrls: readonly string[]): StoredChain {
  return {
    id,
    tabId: 1,
    startedAt: 0,
    startUrl: hopUrls[0] ?? finalUrl,
    committedAt: 0,
    finalUrl,
    hops: hopUrls.map((url) => ({ url, kind: "server" as const, at: 0 })),
    hopUrls
  };
}

function lookups(
  chains: readonly StoredChain[],
  overrides: Partial<CascadeLookups> = {}
): CascadeLookups {
  return {
    chainsEndingAt: (urls) => Promise.resolve(chains.filter((c) => urls.includes(c.finalUrl))),
    isFinalOfOtherChain: (url, excluding) =>
      Promise.resolve(chains.some((c) => c.finalUrl === url && !excluding.includes(c.id))),
    isKept: () => false,
    hasVisibleVisits: () => Promise.resolve(false),
    ...overrides
  };
}

const GITHUB = chain(1, "https://github.com/", [
  "http://github.com/",
  "https://github.com/sessions/two-factor/mobile?redirect=true"
]);

test("deletes the hops of chains that ended at a removed page", async () => {
  const plan = await planCascade(["https://github.com/"], lookups([GITHUB]));
  expect(plan.deleteUrls).toEqual(GITHUB.hopUrls);
  expect(plan.dropChainIds).toEqual([1]);
  expect(plan.skipped).toEqual([]);
});

test("does nothing for an empty removal list", async () => {
  const plan = await planCascade([], lookups([GITHUB]));
  expect(plan).toEqual({ deleteUrls: [], skipped: [], dropChainIds: [] });
});

test("does nothing when no chain ends at the removed page", async () => {
  const plan = await planCascade(["https://other.test/"], lookups([GITHUB]));
  expect(plan.deleteUrls).toEqual([]);
  expect(plan.dropChainIds).toEqual([]);
});

test("skips hops on the keep list", async () => {
  const plan = await planCascade(
    ["https://github.com/"],
    lookups([GITHUB], { isKept: (url) => url.startsWith("http://") })
  );
  expect(plan.deleteUrls).toEqual(["https://github.com/sessions/two-factor/mobile?redirect=true"]);
  expect(plan.skipped).toEqual([{ url: "http://github.com/", reason: "keep-list" }]);
});

test("skips hops that also have visible visits", async () => {
  const plan = await planCascade(
    ["https://github.com/"],
    lookups([GITHUB], { hasVisibleVisits: (url) => Promise.resolve(url === "http://github.com/") })
  );
  expect(plan.skipped).toEqual([{ url: "http://github.com/", reason: "has-visible-visits" }]);
});

test("skips a hop that is still the final page of another chain", async () => {
  const other = chain(2, "http://github.com/", ["http://gh.test/"]);
  const plan = await planCascade(["https://github.com/"], lookups([GITHUB, other]));
  expect(plan.skipped).toEqual([{ url: "http://github.com/", reason: "final-of-other-chain" }]);
  expect(plan.dropChainIds).toEqual([1]);
});

test("never re-deletes a URL that was itself removed", async () => {
  const loop = chain(3, "https://a.test/", ["https://a.test/", "https://b.test/"]);
  const plan = await planCascade(["https://a.test/"], lookups([loop]));
  expect(plan.deleteUrls).toEqual(["https://b.test/"]);
});

test("deduplicates hops shared by several removed chains", async () => {
  const first = chain(4, "https://a.test/1", ["https://sso.test/"]);
  const second = chain(5, "https://a.test/2", ["https://sso.test/"]);
  const plan = await planCascade(
    ["https://a.test/1", "https://a.test/2"],
    lookups([first, second])
  );
  expect(plan.deleteUrls).toEqual(["https://sso.test/"]);
  expect(plan.dropChainIds).toEqual([4, 5]);
});
