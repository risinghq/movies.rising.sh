// The names that an admin gave to lines on the site, on their way to the talk files.
import type { lineNames } from "../db/schema";
import { querySql } from "./sql";
import type { Talk, VoiceSource } from "./voice-file";

type Row = typeof lineNames.$inferSelect;
export type LineName = Pick<Row, "clip" | "line" | "text" | "speaker"> & {
  voice_slug: Row["voiceSlug"];
  post_slug: Row["postSlug"];
  named_at: Row["namedAt"];
};

type Line = Pick<Talk["quotes"][number]["lines"][number], "host" | "unclear" | "text">;
type Lines<L extends Line> = { quotes: { clip: string; lines: L[] }[] };

export function readLineNames(target: { remote: boolean }): LineName[] {
  return querySql<LineName>("SELECT * FROM line_names ORDER BY named_at", target);
}

/** The line a name was given to, or undefined when the file now says something else there. */
function findLine<L extends Line>(talk: Lines<L> | undefined, name: LineName): L | undefined {
  const line = talk?.quotes.find((quote) => quote.clip === name.clip)?.lines[name.line];
  return line?.text === name.text ? line : undefined;
}

/** Puts names in a talk, and returns those whose line has changed since. */
export function applyNames(talk: Lines<Line>, names: readonly LineName[]): LineName[] {
  return names.filter((name) => {
    const line = findLine(talk, name);
    if (!line) return true;

    line.host = name.speaker;
    if (name.speaker === null) line.unclear = true;
    else delete line.unclear;
    return false;
  });
}

/** Whether a load would keep this name. One whose line has changed has nothing to keep. */
export function isInFile(voice: VoiceSource, name: LineName): boolean {
  const line = findLine(voice.talks.get(name.post_slug), name);
  if (!line) return true;
  return line.host === name.speaker && (name.speaker !== null || line.unclear === true);
}

/** Removes the names that were read, and leaves any given since. */
export function forgetNames(voice: VoiceSource, names: readonly LineName[]): string[] {
  const own = names.filter((name) => name.voice_slug === voice.slug);
  if (own.length === 0) return [];
  const last = Math.max(...own.map((name) => name.named_at));
  return [`DELETE FROM line_names WHERE voice_slug = '${voice.slug}' AND named_at <= ${last}`];
}
