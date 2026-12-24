// Loads db/voices into the database: every file, or the slugs given.
// `--remote` loads the deployed D1 database instead of the local one.
import { executeSql } from "./sql";
import { readVoices } from "./voice-file";
import { voiceStatements } from "./voice-sql";

const args = process.argv.slice(2);
const remote = args.includes("--remote");
const voices = readVoices(args.filter((arg) => arg !== "--remote"));
const now = Date.now();

executeSql(
  voices.flatMap((voice) => voiceStatements(voice, now)),
  { remote },
);
console.log(`✓ loaded ${voices.map((voice) => voice.slug).join(", ")}`);
