// Writes the names given on /admin/talk to the talk files. `--remote` reads them
// from the deployed database instead of the local one.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { applyNames, readLineNames, type LineName } from "./line-names";
import { run } from "./sql";
import { talkPath, type Talk } from "./voice-file";

// TypeScript's own types do not have these two parts of JSON yet.
const { parse, rawJSON } = JSON as unknown as {
  parse: (
    text: string,
    revive: (key: string, value: unknown, context: { source?: string }) => unknown,
  ) => unknown;
  rawJSON: (text: string) => unknown;
};

/** Reads a talk whose numbers are written back as they were, so `19.0` does not become `19`. */
function parseTalk(text: string): Talk {
  return parse(text, (_key, value, { source }) =>
    typeof value === "number" && source ? rawJSON(source) : value,
  ) as Talk;
}

/** Returns the names that no longer fit the file. */
function writeNames(path: string, names: readonly LineName[]): readonly LineName[] {
  if (!existsSync(path)) return names;

  const talk = parseTalk(readFileSync(path, "utf8"));
  const lost = applyNames(talk, names);
  writeFileSync(path, JSON.stringify(talk, null, 2));
  return lost;
}

const names = readLineNames({ remote: process.argv.includes("--remote") });
const byFile = Map.groupBy(names, (name) => talkPath(name.voice_slug, name.post_slug));

const lost = [...byFile].flatMap(([path, own]) => writeNames(path, own));
const written = [...byFile.keys()].filter((path) => existsSync(path));
if (written.length > 0) run(`vp fmt ${written.join(" ")}`);

for (const name of lost) {
  console.warn(`${name.post_slug}: ${name.clip} no longer says "${name.text}"`);
}
console.log(`✓ wrote ${names.length - lost.length} names to ${written.length} files`);
