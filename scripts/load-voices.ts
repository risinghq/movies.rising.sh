// Loads db/voices into the database: every file, or the slugs given.
// `--remote` loads the deployed D1 database instead of the local one.
import { forgetNames, isInFile, readLineNames } from "./line-names";
import { executeSql } from "./sql";
import { readVoices } from "./voice-file";
import { voiceStatements } from "./voice-sql";

const args = process.argv.slice(2);
const remote = args.includes("--remote");
const voices = readVoices(args.filter((arg) => arg !== "--remote"));
const now = Date.now();

// The load replaces every line, so a name that is only in the database would be lost.
const names = readLineNames({ remote });
const unwritten = voices.flatMap((voice) =>
  names.filter((name) => name.voice_slug === voice.slug && !isInFile(voice, name)),
);
if (unwritten.length > 0) {
  const command = `bun run voices:names${remote ? " --remote" : ""}`;
  throw new Error(`${unwritten.length} names are not in the files yet. Run ${command} first.`);
}

executeSql(
  voices.flatMap((voice) => [...voiceStatements(voice, now), ...forgetNames(voice, names)]),
  { remote },
);
console.log(`✓ loaded ${voices.map((voice) => voice.slug).join(", ")}`);
