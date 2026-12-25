import type { SqlJsStatic } from "sql.js";
import * as v from "valibot";
import { collectHiddenEntries, type HiddenEntry, type VisitRow } from "./hidden-entries";

const RowSchema = v.tuple([
  v.number(),
  v.number(),
  v.string(),
  v.nullable(v.string()),
  v.number(),
  v.number(),
  v.number()
]);

const VISITS_QUERY = `
  SELECT v.id, u.id, u.url, u.title, v.visit_time, v.transition, v.from_visit
  FROM visits v JOIN urls u ON u.id = v.url`;

export interface ScanResult {
  readonly schemaVersion: number | null;
  readonly totalVisits: number;
  readonly entries: readonly HiddenEntry[];
}

/** The chosen file is an SQLite database, but not a browser's History file. */
export class NotHistoryFileError extends Error {
  constructor() {
    super("This file isn't a browser History file (no urls/visits tables).");
    this.name = "NotHistoryFileError";
  }
}

/** Reads a Chromium History file (SQLite) in memory. Never writes anything back. */
export function scanHistoryFile(sql: SqlJsStatic, bytes: Uint8Array): ScanResult {
  const db = new sql.Database(bytes);
  try {
    const tables = db.exec("SELECT name FROM sqlite_master WHERE type = 'table'");
    const names = new Set(tables[0]?.values.map((row) => String(row[0])) ?? []);
    if (!names.has("visits") || !names.has("urls")) {
      throw new NotHistoryFileError();
    }
    const version = names.has("meta")
      ? db.exec("SELECT value FROM meta WHERE key = 'version'")[0]?.values[0]?.[0]
      : undefined;

    const rows: VisitRow[] = [];
    const statement = db.prepare(VISITS_QUERY);
    try {
      while (statement.step()) {
        const parsed = v.safeParse(RowSchema, statement.get());
        if (!parsed.success) continue;
        const [visitId, urlId, url, title, visitTime, transition, fromVisit] = parsed.output;
        rows.push({
          visitId,
          urlId,
          url,
          title: title ?? "",
          visitTime,
          transition,
          fromVisit
        });
      }
    } finally {
      statement.free();
    }
    return {
      schemaVersion: version === undefined || version === null ? null : Number(version),
      totalVisits: rows.length,
      entries: collectHiddenEntries(rows)
    };
  } finally {
    db.close();
  }
}
