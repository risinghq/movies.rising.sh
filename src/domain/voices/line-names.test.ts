import { sql } from "drizzle-orm";
import { db } from "void/db";
import { beforeEach, describe, expect, it } from "vite-plus/test";
import { applyNames, isInFile, type LineName as StoredName } from "../../../scripts/line-names";
import type { VoiceSource } from "../../../scripts/voice-file";
import { voiceStatements } from "../../../scripts/voice-sql";
import { resetDb } from "@/test/d1";
import { listPassages, listUnnamedPosts, nameLine } from "./line-names";

/** A show with one talk: Ana says the first line, and nobody knows who says the others. */
function show(): VoiceSource {
  const line = (host: string | null, text: string, second: number) => ({
    host,
    main: true,
    text,
    starts: [second],
  });
  const people = { aliases: [], face: null };
  return {
    slug: "show",
    name: "Show",
    kind: "show",
    about: "about",
    url: "https://example.test",
    language: "en",
    titles: { "movie:1": { title: "Film", releaseDate: "2000-01-01", posterPath: null } },
    posts: [
      { title: "one", url: "https://example.test/1", mentions: [{ title: "movie:1" }] },
      {
        title: "written",
        url: "https://example.test/2",
        mentions: [{ title: "movie:1", quote: "it's great" }],
      },
    ],
    postPages: true,
    hosts: [
      { slug: "ana", name: "Ana", personTmdbId: 1, ...people },
      { slug: "ben", name: "Ben", personTmdbId: 2, ...people },
    ],
    guests: [],
    made: [],
    talks: new Map([
      [
        "one",
        {
          durationSeconds: 60,
          hosts: [],
          quotes: [
            {
              title: "movie:1",
              clip: "film",
              startsAtSeconds: 0,
              loudness: "9".repeat(50),
              lines: [line("ana", "hello", 0), line(null, "yes", 1), line(null, "no", 2)],
            },
          ],
        },
      ],
    ]),
  };
}

async function load(voice: VoiceSource) {
  for (const statement of voiceStatements(voice, 0)) await db.run(sql.raw(statement));
}

const said = (line: number, text: string, speaker: string | null) => ({
  voiceSlug: "show",
  postSlug: "one",
  clip: "film",
  line,
  text,
  speaker,
});

async function speakers() {
  const [passage] = await listPassages("show:0");
  return passage?.lines.map((line) => (line.unclear ? "unclear" : line.speaker));
}

beforeEach(async () => {
  await resetDb();
  await load(show());
});

describe("naming who says a line", () => {
  it("counts the heard lines that lack a name", async () => {
    expect(await listUnnamedPosts()).toMatchObject([{ slug: "one", unnamed: 2 }]);

    await nameLine(said(1, "yes", "ben"), 1);
    expect(await listUnnamedPosts()).toMatchObject([{ slug: "one", unnamed: 1 }]);

    await nameLine(said(2, "no", null), 2);
    expect(await listUnnamedPosts()).toEqual([]);
  });

  it("keeps two names given at once, and the last one given to a line", async () => {
    await Promise.all([nameLine(said(1, "yes", null), 1), nameLine(said(2, "no", "ana"), 1)]);
    expect(await speakers()).toEqual(["ana", "unclear", "ana"]);

    await nameLine(said(1, "yes", "ben"), 2);
    expect(await speakers()).toEqual(["ana", "ben", "ana"]);
  });

  it.each([
    ["other words", said(1, "maybe", "ben")],
    ["a line that is not there", said(9, "yes", "ben")],
    ["a stranger", said(1, "yes", "carl")],
  ])("refuses %s", async (_, name) => {
    expect(await nameLine(name, 1)).toBe(false);
    expect(await speakers()).toEqual(["ana", null, null]);
  });
});

describe("writing the names to the talk file", () => {
  it("gives a file that loads the same names", async () => {
    await nameLine(said(1, "yes", "ben"), 1);
    await nameLine(said(2, "no", null), 2);
    const names = await db.all<StoredName>(sql`select * from line_names`);

    const voice = show();
    expect(names.map((name) => isInFile(voice, name))).toEqual([false, false]);
    expect(applyNames(voice.talks.get("one")!, names)).toEqual([]);
    expect(names.map((name) => isInFile(voice, name))).toEqual([true, true]);

    await load(voice);
    expect(await speakers()).toEqual(["ana", "ben", "unclear"]);
  });

  it("leaves out a name whose line now says something else", async () => {
    await nameLine(said(1, "yes", "ben"), 1);
    const names = await db.all<StoredName>(sql`select * from line_names`);

    const voice = show();
    const talk = voice.talks.get("one")!;
    talk.quotes[0]!.lines[1]!.text = "yes, sure";

    expect(applyNames(talk, names)).toEqual(names);
    expect(talk).toMatchObject({ quotes: [{ lines: [{}, { host: null }, {}] }] });
  });
});
