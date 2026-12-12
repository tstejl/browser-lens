import { describe, expect, test } from "bun:test";
import path from "node:path";
import initSqlJs from "sql.js";
import { scanHistoryFile } from "../src/deep-scan/read-history";
import { chromeTimeToMs, hiddenReason, isVisibleTransition } from "../src/deep-scan/visibility";

const CHAIN_START = 0x10000000;
const CHAIN_END = 0x20000000;
const CLIENT_REDIRECT = 0x40000000;
const SERVER_REDIRECT = 0x80000000;
const LINK = 0;
const TYPED = 1;
const AUTO_SUBFRAME = 3;

/** The History file stores transitions as signed 32-bit integers. */
const signed = (value: number): number => value | 0;
const chromeTime = (ms: number): number => (ms + 11_644_473_600_000) * 1000;

const sql = await initSqlJs({
  locateFile: (file) => path.join(import.meta.dir, "..", "node_modules", "sql.js", "dist", file)
});

function historyFile(): Uint8Array {
  const db = new sql.Database();
  db.run(`
    CREATE TABLE meta (key TEXT, value TEXT);
    INSERT INTO meta VALUES ('version', '70');
    CREATE TABLE urls (id INTEGER PRIMARY KEY, url TEXT, title TEXT, typed_count INTEGER);
    CREATE TABLE visits (id INTEGER PRIMARY KEY, url INTEGER, visit_time INTEGER,
      from_visit INTEGER, transition INTEGER);
  `);
  const urls: [number, string, string, number][] = [
    [1, "http://github.com/", "", 1],
    [2, "https://github.com/sessions/two-factor/mobile?redirect=true", "", 0],
    [3, "https://github.com/", "GitHub", 0],
    [4, "https://ads.test/frame", "", 0],
    [5, "https://luna.amazon.com/", "Luna", 0]
  ];
  for (const row of urls) db.run("INSERT INTO urls VALUES (?, ?, ?, ?)", row);
  const visits: [number, number, number, number, number][] = [
    // http -> https: first hop of a typed chain, then the visible final page.
    [10, 1, chromeTime(1000), 0, signed(TYPED | CHAIN_START)],
    [11, 3, chromeTime(1001), 10, signed(TYPED | CHAIN_END | SERVER_REDIRECT)],
    // 2FA hop that server-redirects to github.com.
    [20, 2, chromeTime(2000), 0, signed(LINK | CHAIN_START)],
    [21, 3, chromeTime(2001), 20, signed(LINK | CHAIN_END | SERVER_REDIRECT)],
    // An embedded page.
    [30, 4, chromeTime(3000), 0, signed(AUTO_SUBFRAME | CHAIN_START | CHAIN_END)],
    // Luna: one visible visit and one hidden hop.
    [40, 5, chromeTime(4000), 0, signed(LINK | CHAIN_START | CHAIN_END)],
    [41, 5, chromeTime(5000), 0, signed(LINK | CHAIN_START | CLIENT_REDIRECT)]
  ];
  for (const row of visits) db.run("INSERT INTO visits VALUES (?, ?, ?, ?, ?)", row);
  const bytes = db.export();
  db.close();
  return bytes;
}

describe("visibility", () => {
  test("follows Chromium's TransitionIsVisible", () => {
    expect(isVisibleTransition(signed(LINK | CHAIN_END))).toBe(true);
    expect(isVisibleTransition(signed(LINK | CHAIN_START))).toBe(false);
    expect(isVisibleTransition(signed(AUTO_SUBFRAME | CHAIN_END))).toBe(false);
    expect(isVisibleTransition(signed(10 | CHAIN_END))).toBe(false);
  });

  test("names the reason", () => {
    expect(hiddenReason(signed(AUTO_SUBFRAME | CHAIN_END))).toBe("embedded page");
    expect(hiddenReason(signed(LINK | CHAIN_START))).toBe("redirect hop");
  });

  test("converts Chromium timestamps", () => {
    expect(chromeTimeToMs(chromeTime(1_765_000_000_000))).toBe(1_765_000_000_000);
  });
});

describe("scanHistoryFile", () => {
  test("lists URLs with hidden visits, newest first, with what they led to", () => {
    const result = scanHistoryFile(sql, historyFile());
    expect(result.schemaVersion).toBe(70);
    expect(result.totalVisits).toBe(7);
    expect(result.entries.map((entry) => entry.url)).toEqual([
      "https://luna.amazon.com/",
      "https://ads.test/frame",
      "https://github.com/sessions/two-factor/mobile?redirect=true",
      "http://github.com/"
    ]);
    const [luna, frame, twoFactor, http] = result.entries;
    expect(luna).toMatchObject({ hiddenVisits: 1, visibleVisits: 1, lastHiddenVisit: 5000 });
    expect(frame?.reasons).toEqual(["embedded page"]);
    expect(twoFactor?.ledTo).toEqual(["https://github.com/"]);
    expect(http).toMatchObject({ typedCount: 1, ledTo: ["https://github.com/"] });
  });

  test("rejects a file that isn't a History database", () => {
    const db = new sql.Database();
    db.run("CREATE TABLE other (id INTEGER)");
    const bytes = db.export();
    db.close();
    expect(() => scanHistoryFile(sql, bytes)).toThrow("isn't a Chromium History database");
  });
});
