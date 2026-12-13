import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import initSqlJs from "sql.js";
import { isVisibleTransition } from "../../src/deep-scan/visibility";
import { visitRows } from "./history-rows";
import type { SyntheticNavigation } from "./synthetic-history";

/**
 * Writes navigations straight into a profile's History file (SQLite), with any visit time:
 * history from before the extension was installed, which only Deep Scan can find.
 *
 * The browser must be closed: Chromium holds the file open with an exclusive lock and would
 * overwrite the change. Launch the profile once first so Chromium creates the file and its
 * schema; only the columns every recent schema has are written.
 */
export async function writeHistoryFile(
  profile: string,
  navigations: readonly SyntheticNavigation[]
): Promise<void> {
  const file = path.join(profile, "Default", "History");
  const sql = await initSqlJs({
    locateFile: (name) =>
      path.join(import.meta.dir, "..", "..", "node_modules", "sql.js", "dist", name)
  });
  const db = new sql.Database(readFileSync(file));
  try {
    db.run("BEGIN");
    const rows = visitRows(navigations);
    const urlIds = new Map<string, number>();
    const urlId = (url: string): number => {
      const known = urlIds.get(url);
      if (known !== undefined) return known;
      const existing = db.exec("SELECT id FROM urls WHERE url = ?", [url])[0]?.values[0]?.[0];
      if (typeof existing === "number") {
        urlIds.set(url, existing);
        return existing;
      }
      db.run(
        "INSERT INTO urls (url, title, visit_count, typed_count, last_visit_time, hidden) VALUES (?, '', 0, 0, 0, 1)",
        [url]
      );
      const id = Number(db.exec("SELECT last_insert_rowid()")[0]?.values[0]?.[0]);
      urlIds.set(url, id);
      return id;
    };

    const visitIds = new Map<number, number>();
    for (const row of rows) {
      const id = urlId(row.url);
      db.run("INSERT INTO visits (url, visit_time, from_visit, transition) VALUES (?, ?, ?, ?)", [
        id,
        row.visitTime,
        visitIds.get(row.fromIndex) ?? 0,
        row.transition
      ]);
      visitIds.set(row.index, Number(db.exec("SELECT last_insert_rowid()")[0]?.values[0]?.[0]));
      const visible = isVisibleTransition(row.transition);
      db.run(
        `UPDATE urls SET
           title = CASE WHEN ? <> '' THEN ? ELSE title END,
           visit_count = visit_count + ?,
           typed_count = typed_count + ?,
           last_visit_time = MAX(last_visit_time, ?),
           hidden = CASE WHEN ? THEN 0 ELSE hidden END
         WHERE id = ?`,
        [
          row.title,
          row.title,
          visible ? 1 : 0,
          row.typed ? 1 : 0,
          row.visitTime,
          visible ? 1 : 0,
          id
        ]
      );
    }
    db.run("COMMIT");
    writeFileSync(file, db.export());
  } finally {
    db.close();
  }
}
