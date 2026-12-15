/**
 * Property tests for everything that decides what leaves history (DESIGN §11.1).
 * Each property runs on hundreds of generated cases; fast-check shrinks any failure
 * to a minimal example.
 */
import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";
import { planCascade, type CascadeLookups } from "../src/cascade/plan";
import { guardDeletion, type DeletionKind } from "../src/deletion/guard";
import { bulkSelectable, keepStatus, pickGroups } from "../src/history/bulk";
import type { HistoryEntry } from "../src/history/query";
import { clickItem, EMPTY_SELECTION, selectItems, toggleAll } from "../src/history/selection";
import { parseKeepList } from "../src/keep-list";
import type { StoredChain } from "../src/ledger/ledger-db";

const RUNS = { numRuns: 500 } as const;

const URLS = [
  "https://a.com/",
  "https://a.com/login?next=1",
  "https://sso.a.com/auth",
  "https://b.org/page",
  "https://b.org/page?utm_source=x",
  "https://c.net/r?id=7",
  "https://www.c.net/",
  "http://c.net/",
  "https://d.io/x?fbclid=1",
  "https://e.dev/"
] as const;

const url: fc.Arbitrary<string> = fc.constantFrom(...URLS);
const urlSet = fc.uniqueArray(url, { maxLength: URLS.length });

interface World {
  readonly chains: readonly StoredChain[];
  readonly removed: readonly string[];
  readonly kept: ReadonlySet<string>;
  readonly visible: ReadonlySet<string>;
}

const world: fc.Arbitrary<World> = fc
  .record({
    chainSpecs: fc.array(fc.record({ finalUrl: url, hops: fc.array(url, { maxLength: 4 }) }), {
      maxLength: 8
    }),
    removed: urlSet,
    kept: urlSet,
    visible: urlSet
  })
  .map(({ chainSpecs, removed, kept, visible }) => ({
    chains: chainSpecs.map((spec, index): StoredChain => ({
      id: index + 1,
      tabId: 1,
      startedAt: 0,
      startUrl: spec.hops[0] ?? spec.finalUrl,
      committedAt: 0,
      finalUrl: spec.finalUrl,
      hops: spec.hops.map((hop) => ({ url: hop, kind: "server" as const, at: 0 })),
      hopUrls: spec.hops
    })),
    removed,
    kept: new Set(kept),
    visible: new Set(visible)
  }));

function lookupsFor(w: World): CascadeLookups {
  return {
    chainsEndingAt: (urls) =>
      Promise.resolve(w.chains.filter((chain) => urls.includes(chain.finalUrl))),
    isFinalOfOtherChain: (target, excluding) =>
      Promise.resolve(
        w.chains.some((chain) => chain.finalUrl === target && !excluding.includes(chain.id))
      ),
    isKept: (target) => w.kept.has(target),
    hasVisibleVisits: (target) => Promise.resolve(w.visible.has(target))
  };
}

describe("planCascade", () => {
  test("only deletes hops of chains that ended at a removed page", async () => {
    await fc.assert(
      fc.asyncProperty(world, async (w) => {
        const plan = await planCascade(w.removed, lookupsFor(w));
        const allowed = new Set(
          w.chains
            .filter((chain) => w.removed.includes(chain.finalUrl))
            .flatMap((chain) => chain.hopUrls)
        );
        for (const hop of plan.deleteUrls) expect(allowed.has(hop)).toBe(true);
      }),
      RUNS
    );
  });

  test("never deletes a kept URL, a visible URL or the final page of a surviving chain", async () => {
    await fc.assert(
      fc.asyncProperty(world, async (w) => {
        const plan = await planCascade(w.removed, lookupsFor(w));
        const dropped = new Set(plan.dropChainIds);
        const survivingFinals = new Set(
          w.chains.filter((chain) => !dropped.has(chain.id)).map((chain) => chain.finalUrl)
        );
        for (const hop of plan.deleteUrls) {
          expect(w.kept.has(hop)).toBe(false);
          expect(w.visible.has(hop)).toBe(false);
          expect(survivingFinals.has(hop)).toBe(false);
        }
      }),
      RUNS
    );
  });

  test("decides each candidate exactly once and never re-deletes a removed page", async () => {
    await fc.assert(
      fc.asyncProperty(world, async (w) => {
        const plan = await planCascade(w.removed, lookupsFor(w));
        const decided = [...plan.deleteUrls, ...plan.skipped.map((item) => item.url)];
        expect(new Set(decided).size).toBe(decided.length);
        for (const target of decided) expect(w.removed.includes(target)).toBe(false);
      }),
      RUNS
    );
  });

  test("drops exactly the chains whose final page was removed", async () => {
    await fc.assert(
      fc.asyncProperty(world, async (w) => {
        const plan = await planCascade(w.removed, lookupsFor(w));
        const expected = w.chains
          .filter((chain) => w.removed.includes(chain.finalUrl))
          .map((chain) => chain.id);
        expect([...plan.dropChainIds].toSorted((x, y) => x - y)).toEqual(
          expected.toSorted((x, y) => x - y)
        );
      }),
      RUNS
    );
  });
});

describe("guardDeletion", () => {
  const kind = fc.constantFrom<DeletionKind>("user-selected", "deep-scan", "cascade-hop");
  const anyString = fc.oneof(url, fc.string(), fc.constantFrom("", " https://a.com/", "a.com"));

  test("allows and refuses each requested URL once, and nothing else", async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(anyString), kind, urlSet, urlSet, async (urls, k, kept, vis) => {
        const result = await guardDeletion(urls, k, {
          isKept: (target) => kept.includes(target),
          hasVisibleVisits: (target) => Promise.resolve(vis.includes(target))
        });
        const decided = [...result.allowed, ...result.refused.map((item) => item.url)];
        expect(decided.toSorted()).toEqual([...new Set(urls)].toSorted());
      }),
      RUNS
    );
  });

  test("automatic deletions never touch the keep list; cascades never touch visible URLs", async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(anyString), kind, urlSet, urlSet, async (urls, k, kept, vis) => {
        const result = await guardDeletion(urls, k, {
          isKept: (target) => kept.includes(target),
          hasVisibleVisits: (target) => Promise.resolve(vis.includes(target))
        });
        for (const target of result.allowed) {
          expect(() => new URL(target)).not.toThrow();
          if (k === "cascade-hop") expect(kept.includes(target)).toBe(false);
          if (k === "cascade-hop") expect(vis.includes(target)).toBe(false);
        }
      }),
      RUNS
    );
  });
});

describe("bulk select", () => {
  const entry = url.map((target): HistoryEntry => ({
    url: target,
    title: "",
    lastVisitTime: 0,
    visitCount: 1,
    typedCount: 0
  }));
  const keepList = fc
    .uniqueArray(fc.constantFrom("a.com", "b.org", "c.net", "https://d.io/", "re:e\\.dev"), {
      maxLength: 5
    })
    .map((lines) => parseKeepList(lines.join("\n")).rules);

  test("picks every entry except clean keep-list pages, and nothing that wasn't shown", () => {
    fc.assert(
      fc.property(fc.array(entry), keepList, (entries, rules) => {
        const picked = new Set(bulkSelectable(entries, rules));
        for (const shown of entries) {
          expect(picked.has(shown.url)).toBe(keepStatus(shown.url, rules) !== "clean-kept");
        }
        for (const target of picked) {
          expect(entries.some((shown) => shown.url === target)).toBe(true);
        }
      }),
      RUNS
    );
  });
});

describe("pickGroups", () => {
  const entry = url.map((target): HistoryEntry => ({
    url: target,
    title: "",
    lastVisitTime: 0,
    visitCount: 1,
    typedCount: 0
  }));
  const keepList = fc
    .uniqueArray(fc.constantFrom("a.com", "b.org", "c.net", "https://d.io/", "re:e\\.dev"), {
      maxLength: 5
    })
    .map((lines) => parseKeepList(lines.join("\n")).rules);
  const groups = fc
    .array(fc.array(entry, { maxLength: 4 }), { maxLength: 5 })
    .map((lists) => lists.map((entries, index) => ({ id: `g${String(index)}`, entries })));

  test("picks only pages of selected groups, never clean keep-list pages, each once", () => {
    fc.assert(
      fc.property(
        groups,
        fc.uniqueArray(fc.constantFrom("g0", "g1", "g2", "g3", "g4")),
        keepList,
        (list, selectedIds, rules) => {
          const selectedGroups: ReadonlySet<string> = new Set(selectedIds);
          const picked = pickGroups(list, selectedGroups, rules);
          expect(new Set(picked.urls).size).toBe(picked.urls.length);
          const inSelected = list
            .filter((group) => selectedGroups.has(group.id))
            .flatMap((group) => group.entries);
          for (const target of picked.urls) {
            expect(inSelected.some((shown) => shown.url === target)).toBe(true);
            expect(keepStatus(target, rules)).not.toBe("clean-kept");
          }
          for (const shown of inSelected) {
            if (keepStatus(shown.url, rules) !== "clean-kept")
              expect(picked.urls).toContain(shown.url);
          }
          expect(picked.skippedKept).toBe(
            inSelected.filter((shown) => keepStatus(shown.url, rules) === "clean-kept").length
          );
        }
      ),
      RUNS
    );
  });
});

describe("selection", () => {
  const order = fc.uniqueArray(url, { minLength: 1 });

  test("a plain click changes only the clicked item", () => {
    fc.assert(
      fc.property(order, urlSet, url, (items, selected, target) => {
        const before = new Set(selected);
        const after = clickItem(items, { selected: before, anchor: null }, target, false).selected;
        for (const other of URLS) {
          if (other !== target) expect(after.has(other)).toBe(before.has(other));
        }
        expect(after.has(target)).toBe(!before.has(target));
      }),
      RUNS
    );
  });

  test("a shift-click changes only shown items between the anchor and the target", () => {
    fc.assert(
      fc.property(order, urlSet, url, url, (items, selected, anchor, target) => {
        const before = new Set(selected);
        const after = clickItem(items, { selected: before, anchor }, target, true).selected;
        const changed = URLS.filter((other) => after.has(other) !== before.has(other));
        if (!items.includes(anchor) || !items.includes(target)) {
          expect(changed.every((other) => other === target)).toBe(true);
          return;
        }
        const indexes = changed.map((other) => items.indexOf(other)).toSorted((x, y) => x - y);
        for (const index of indexes) expect(index).toBeGreaterThanOrEqual(0);
        const first = indexes[0];
        const last = indexes.at(-1);
        if (first === undefined || last === undefined) return;
        const lo = Math.min(items.indexOf(anchor), items.indexOf(target));
        const hi = Math.max(items.indexOf(anchor), items.indexOf(target));
        expect(first).toBeGreaterThanOrEqual(lo);
        expect(last).toBeLessThanOrEqual(hi);
      }),
      RUNS
    );
  });

  test("select-all and toggle-all never add items that weren't passed in", () => {
    fc.assert(
      fc.property(urlSet, urlSet, (selected, items) => {
        const start = { selected: new Set(selected), anchor: null };
        for (const next of [selectItems(start, items), toggleAll(start, items)]) {
          for (const target of next.selected) {
            expect(selected.includes(target) || items.includes(target)).toBe(true);
          }
        }
        expect(selectItems(EMPTY_SELECTION, []).selected.size).toBe(0);
      }),
      RUNS
    );
  });
});
