import { execSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type SqlValue = string | number | null | undefined;

function literal(value: SqlValue): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return String(value);
  return `'${value.replaceAll("'", "''")}'`;
}

// D1 rejects a statement over 100 KB, so a long insert is split.
const ROWS_PER_INSERT = 100;

/** Multi-row inserts. The keys of the first row name the columns. */
export function insertRows(
  table: string,
  rows: readonly Record<string, SqlValue>[],
  onConflict = "",
): string[] {
  if (rows.length === 0) return [];
  const columns = Object.keys(rows[0]);
  const statements: string[] = [];
  for (let start = 0; start < rows.length; start += ROWS_PER_INSERT) {
    const values = rows
      .slice(start, start + ROWS_PER_INSERT)
      .map((row) => `(${columns.map((column) => literal(row[column])).join(", ")})`);
    statements.push(
      `INSERT INTO ${table} (${columns.join(", ")}) VALUES ${values.join(", ")} ${onConflict}`.trim(),
    );
  }
  return statements;
}

export function deleteWhere(table: string, column: string, value: string): string {
  return `DELETE FROM ${table} WHERE ${column} = ${literal(value)}`;
}

export function run(command: string) {
  execSync(command, { stdio: "inherit" });
}

export function executeSql(statements: readonly string[], target: { remote: boolean }) {
  mkdirSync("tmp", { recursive: true });
  const file = join("tmp", `track-${Date.now()}.sql`);
  writeFileSync(file, statements.map((statement) => `${statement};`).join("\n"));
  try {
    run(`vp exec void db execute${target.remote ? " --remote" : ""} --file "${file}"`);
  } finally {
    rmSync(file, { force: true });
  }
}
