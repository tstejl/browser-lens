import { describe, expect, test } from "bun:test";
import * as fc from "fast-check";
import type { StoredChain } from "../src/ledger/ledger-db";
import { planRetention, type RetentionLookups, type RetentionPlan } from "../src/retention/plan";
import { parseRetention, retentionFor } from "../src/retention/policy";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

describe("parseRetention", () => {
  test("reads default and domain rules, comments and units", () => {
    const parsed = parseRetention("# hops\n* 7d\nAccounts.Google.com 1h\n.c.net 30m\n");
    expect(parsed.errors).toEqual([]);
    expect(parsed.rules).toEqual([
      { domain: "*", ms: 7 * DAY },
      { domain: "accounts.google.com", ms: HOUR },
      { domain: "c.net", ms: 30 * 60_000 }
    ]);
  });

  test("reports malformed and duplicate lines with line numbers", () => {
    const parsed = parseRetention("* 7d\nfoo\na.com 1w\n* 1d\nb.com -1h");
    expect(parsed.errors.map((error) => error.line)).toEqual([2, 3, 4, 5]);
    expect(parsed.rules).toHaveLength(1);
  });
});

describe("retentionFor", () => {
  const { rules } = parseRetention("* 7d\ngoogle.com 1d\naccounts.google.com 1h");

  test("the most specific domain wins, then the default", () => {
    expect(retentionFor("https://accounts.google.com/x", rules)).toBe(HOUR);
    expect(retentionFor("https://www.google.com/url?q=1", rules)).toBe(DAY);
    expect(retentionFor("https://notgoogle.com/", rules)).toBe(7 * DAY);
  });

  test("no rule means no retention", () => {
    expect(retentionFor("https://a.com/", parseRetention("b.com 1h").rules)).toBeNull();
    expect(retentionFor("not a url", rules)).toBeNull();
  });
});

const URLS = [
  "https://accounts.google.com/a",
  "https://www.google.com/url?q=1",
  "https://a.com/r",
  "https://b.org/hop",
  "https://c.net/x"
] as const;
const url: fc.Arbitrary<string> = fc.constantFrom(...URLS);
const urlSet = fc.uniqueArray(url, { maxLength: URLS.length });
const NOW = 100 * DAY;
const time = fc.integer({ min: 80 * DAY, max: NOW });

function chain(id: number, at: number, hops: readonly string[]): StoredChain {
  return {
    id,
    tabId: 1,
    startedAt: at,
    startUrl: hops[0] ?? "https://final.test/",
    committedAt: at,
    finalUrl: "https://final.test/",
    hops: hops.map((hop) => ({ url: hop, kind: "server" as const, at })),
    hopUrls: hops
  };
}

function lookups(overrides: Partial<RetentionLookups> = {}): RetentionLookups {
  return {
    isKept: () => false,
    hasVisibleVisits: () => Promise.resolve(false),
    latestVisit: () => Promise.resolve(null),
    ...overrides
  };
}

describe("planRetention", () => {
  const rules = parseRetention("* 7d\naccounts.google.com 1h").rules;

  test("deletes hops past their retention and keeps fresh ones", async () => {
    const plan = await planRetention(
      NOW,
      [
        chain(1, NOW - 2 * HOUR, ["https://accounts.google.com/a", "https://a.com/r"]),
        chain(2, NOW - 8 * DAY, ["https://b.org/hop"])
      ],
      rules,
      lookups()
    );
    expect(plan.deleteUrls.toSorted()).toEqual([
      "https://accounts.google.com/a",
      "https://b.org/hop"
    ]);
    expect(plan.skipped).toEqual([]);
  });

  test("a recent visit protects a hop even when an older chain recorded it", async () => {
    const plan = await planRetention(NOW, [chain(1, NOW - 8 * DAY, ["https://b.org/hop"])], rules, {
      ...lookups(),
      latestVisit: () => Promise.resolve(NOW - HOUR)
    });
    expect(plan.deleteUrls).toEqual([]);
    expect(plan.skipped).toEqual([{ url: "https://b.org/hop", reason: "recent-visit" }]);
  });

  test("never deletes a kept, visible or recently visited hop, or anything not in the Ledger", async () => {
    const world = fc.record({
      chains: fc.array(fc.record({ at: time, hops: fc.array(url, { maxLength: 3 }) }), {
        maxLength: 6
      }),
      kept: urlSet,
      visible: urlSet,
      latest: fc.dictionary(url, time)
    });
    await fc.assert(
      fc.asyncProperty(world, async (w) => {
        const chains = w.chains.map((spec, index) => chain(index + 1, spec.at, spec.hops));
        const plan = await planRetention(NOW, chains, rules, {
          isKept: (target) => w.kept.includes(target),
          hasVisibleVisits: (target) => Promise.resolve(w.visible.includes(target)),
          latestVisit: (target) => Promise.resolve(w.latest[target] ?? null)
        });
        for (const target of plan.deleteUrls) {
          const ms = retentionFor(target, rules);
          expect(ms).not.toBeNull();
          const cutoff = NOW - (ms ?? 0);
          const recorded = chains.filter((c) => c.hopUrls.includes(target));
          expect(recorded.length).toBeGreaterThan(0);
          for (const c of recorded) expect(c.committedAt).toBeLessThan(cutoff);
          expect(w.kept.includes(target)).toBe(false);
          expect(w.visible.includes(target)).toBe(false);
          const latest = w.latest[target];
          if (latest !== undefined) expect(latest).toBeLessThan(cutoff);
        }
        expect(new Set(plan.deleteUrls).size).toBe(plan.deleteUrls.length);
      }),
      { numRuns: 500 }
    );
  });
});

describe("planRetention reference model", () => {
  const policy = parseRetention("a.com 1h\n* 7d\nwww.c.net 2d").rules;
  const hopUrls = [...URLS, "https://www.c.net/z", "https://no-rule.test/"];
  const anyHop: fc.Arbitrary<string> = fc.constantFrom(...hopUrls);
  const someHops = fc.uniqueArray(anyHop, { maxLength: hopUrls.length });

  test("decides every recorded hop exactly as the rules say", async () => {
    const world = fc.record({
      chains: fc.array(
        fc.record({
          at: time,
          committedAfter: fc.integer({ min: 0, max: 3 * DAY }),
          hops: fc.array(anyHop, { maxLength: 3 })
        }),
        { maxLength: 6 }
      ),
      kept: someHops,
      visible: someHops,
      latest: fc.dictionary(anyHop, time)
    });
    await fc.assert(
      fc.asyncProperty(world, async (w) => {
        const chains = w.chains.map((spec, index): StoredChain => ({
          ...chain(index + 1, spec.at, spec.hops),
          committedAt: spec.at + spec.committedAfter
        }));
        const narrow = parseRetention("* 7d").rules;
        const rules = w.chains.length % 2 === 0 ? policy : narrow;
        const plan = await planRetention(NOW, chains, rules, {
          isKept: (target) => w.kept.includes(target),
          hasVisibleVisits: (target) => Promise.resolve(w.visible.includes(target)),
          latestVisit: (target) => Promise.resolve(w.latest[target] ?? null)
        });

        const expectedDelete: string[] = [];
        const expectedSkipped: RetentionPlan["skipped"][number][] = [];
        const lastSeen = new Map<string, number>();
        for (const c of chains) {
          for (const hop of c.hops) {
            lastSeen.set(hop.url, Math.max(lastSeen.get(hop.url) ?? 0, hop.at, c.committedAt));
          }
        }
        for (const [target, seen] of lastSeen) {
          const ms = retentionFor(target, rules);
          if (ms === null || seen >= NOW - ms) continue;
          const latest = w.latest[target];
          if (w.kept.includes(target)) expectedSkipped.push({ url: target, reason: "keep-list" });
          else if (latest !== undefined && latest >= NOW - ms) {
            expectedSkipped.push({ url: target, reason: "recent-visit" });
          } else if (w.visible.includes(target)) {
            expectedSkipped.push({ url: target, reason: "has-visible-visits" });
          } else expectedDelete.push(target);
        }
        expect(plan.deleteUrls).toEqual(expectedDelete);
        expect(plan.skipped).toEqual(expectedSkipped);
      }),
      { numRuns: 1000 }
    );
  });
});

describe("retention rule edge cases", () => {
  test("the most specific domain wins whatever the line order", () => {
    const rules = parseRetention("accounts.google.com 1h\ngoogle.com 1d\n* 7d").rules;
    expect(retentionFor("https://accounts.google.com/", rules)).toBe(HOUR);
    expect(retentionFor("https://mail.google.com/", rules)).toBe(DAY);
  });

  test("a line must be exactly '<domain or *> <number><unit>'", () => {
    const parsed = parseRetention("x a.com 1h\na.com 1hx\n  b.com\t2d  \n..c.com 1m\nd.com  3h");
    expect(parsed.errors.map((error) => [error.line, error.message])).toEqual([
      [1, 'Expected "<domain or *> <number><m|h|d>"'],
      [2, 'Expected "<domain or *> <number><m|h|d>"']
    ]);
    expect(parsed.rules).toEqual([
      { domain: "b.com", ms: 2 * DAY },
      { domain: "c.com", ms: 60_000 },
      { domain: "d.com", ms: 3 * HOUR }
    ]);
  });

  test("a domain named like the default doesn't replace it", () => {
    const rules = parseRetention("* 2h").rules;
    expect(retentionFor("https://anything.test/", rules)).toBe(2 * HOUR);
    expect(parseRetention("a.com 1h\na.com 2h").errors).toEqual([
      { line: 2, message: '"a.com" already has a rule' }
    ]);
  });
});
