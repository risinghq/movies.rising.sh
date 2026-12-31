import { execFileSync, execSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type SqlValue = string | number | null | undefined;

function literal(value: SqlValue): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return String(value);
  return `'${value.replaceAll("'", "''")}'`;
}

// D1 rejects a statement over 100 KB, so a long insert is split. The rest is
// room for the statement's own words.
const VALUES_BYTES_PER_INSERT = 90_000;

/** Joins values into lists that each fit one statement. */
function valueLists(values: readonly string[]): string[] {
  const lists: string[][] = [];
  let bytes = Infinity;
  for (const value of values) {
    const added = Buffer.byteLength(value) + 2;
    if (bytes + added > VALUES_BYTES_PER_INSERT) {
      lists.push([]);
      bytes = 0;
    }
    lists[lists.length - 1].push(value);
    bytes += added;
  }
  return lists.map((list) => list.join(", "));
}

/** Multi-row inserts. The keys of the first row name the columns. */
export function insertRows(
  table: string,
  rows: readonly Record<string, SqlValue>[],
  onConflict = "",
): string[] {
  if (rows.length === 0) return [];
  const columns = Object.keys(rows[0]);
  const values = rows.map((row) => `(${columns.map((column) => literal(row[column])).join(", ")})`);
  return valueLists(values).map((list) =>
    `INSERT INTO ${table} (${columns.join(", ")}) VALUES ${list} ${onConflict}`.trim(),
  );
}

export function deleteWhere(table: string, column: string, value: string): string {
  return `DELETE FROM ${table} WHERE ${column} = ${literal(value)}`;
}

export function run(command: string) {
  execSync(command, { stdio: "inherit" });
}

/** The rows that one statement reads. */
export function querySql<Row>(statement: string, target: { remote: boolean }): Row[] {
  const place = target.remote ? ["--remote", "--yes"] : [];
  const output = execFileSync(
    "vp",
    ["exec", "void", "db", "execute", ...place, "--json", statement],
    { encoding: "utf8" },
  );
  const [{ results }] = JSON.parse(output) as [{ results: Row[] }];
  return results;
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
