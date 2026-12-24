// The formats of db/voices/<voice>.json and db/voices/talk/<voice>/<post>.json.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as v from "valibot";

const VOICES_DIR = "db/voices";
const TALK_DIR = join(VOICES_DIR, "talk");

const slug = v.pipe(v.string(), v.regex(/^[a-z0-9-]+$/));
const seconds = v.pipe(v.number(), v.integer(), v.minValue(0));
const titleKey = v.pipe(v.string(), v.regex(/^(?:movie|show):\d+$/));

const voiceFile = v.strictObject({
  slug,
  name: v.string(),
  kind: v.picklist(["show", "person"]),
  about: v.string(),
  url: v.pipe(v.string(), v.url()),
  language: v.string(),
  personTmdbId: v.optional(v.number()),
  /**
   * Who speaks on a show. A show with hosts has a page for each post, whose
   * address comes from the post's title, so changing a title moves its page.
   */
  hosts: v.optional(
    v.array(
      v.strictObject({
        slug,
        name: v.string(),
        face: v.pipe(v.string(), v.regex(/^[a-z0-9-]+\.jpg$/)),
      }),
    ),
    [],
  ),
  /** Every title the posts mention, by "movie:603". */
  titles: v.record(
    titleKey,
    v.strictObject({
      title: v.string(),
      releaseDate: v.nullable(v.string()),
      posterPath: v.nullable(v.string()),
    }),
  ),
  /** Newest first. */
  posts: v.array(
    v.strictObject({
      title: v.string(),
      url: v.pipe(v.string(), v.url()),
      publishedBy: v.optional(v.string()),
      publishedOn: v.optional(v.pipe(v.string(), v.isoDate())),
      featuring: v.optional(v.string()),
      mentions: v.pipe(
        v.array(
          v.strictObject({
            title: titleKey,
            /** What a person says in their own post. A show's quotes are in its talk files. */
            quote: v.optional(v.string()),
            startsAtSeconds: v.optional(v.number()),
          }),
        ),
        v.minLength(1),
      ),
    }),
  ),
});

const otherLines = v.optional(
  v.array(v.strictObject({ host: v.nullable(slug), text: v.string() })),
  [],
);

/** What the hosts say in one post. The file is named after the post's page. */
const talkFile = v.strictObject({
  durationSeconds: seconds,
  /** The hosts who were there. */
  hosts: v.array(slug),
  quotes: v.array(
    v.strictObject({
      title: titleKey,
      host: slug,
      /** Word for word, without stutters. */
      text: v.string(),
      /** What a reader needs to know first, in the voice's language. */
      context: v.optional(v.string()),
      /** The audio file's name, without its extension. */
      clip: slug,
      startsAtSeconds: seconds,
      /** What others say in the clip, around the quote. */
      before: otherLines,
      after: otherLines,
    }),
  ),
});

type VoiceFile = v.InferOutput<typeof voiceFile>;
export type Talk = v.InferOutput<typeof talkFile>;
export type Post = VoiceFile["posts"][number];
/** A voice with the talk of its posts, by the post's page. */
export type VoiceSource = VoiceFile & { talks: ReadonlyMap<string, Talk> };

/** The last part of the post's address, or null when it has no page. */
export function pageSlug(voice: VoiceFile, post: Post): string | null {
  if (voice.hosts.length === 0) return null;
  return post.title
    .normalize("NFD")
    .replace(/\p{Mark}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function assertTalkFits(voice: VoiceFile, page: string, talk: Talk) {
  const post = voice.posts.find((candidate) => pageSlug(voice, candidate) === page);
  if (!post) throw new Error(`${voice.slug}: no post has the page ${page}`);

  const titles = new Set(post.mentions.map((mention) => mention.title));
  const stray = talk.quotes.find((quote) => !titles.has(quote.title));
  if (stray) throw new Error(`${page}: ${stray.clip} is about a title the post does not mention`);

  const hosts = new Set(voice.hosts.map((host) => host.slug));
  const speakers = talk.quotes.flatMap(({ host, before, after }) => [
    host,
    ...[...before, ...after].flatMap((line) => line.host ?? []),
  ]);
  const stranger = [...talk.hosts, ...speakers].find((host) => !hosts.has(host));
  if (stranger) throw new Error(`${page}: ${stranger} is not a host of ${voice.slug}`);
}

function readJson<Schema extends v.GenericSchema>(schema: Schema, path: string) {
  const parsed = v.safeParse(schema, JSON.parse(readFileSync(path, "utf8")));
  if (parsed.success) return parsed.output;
  throw new Error(`${path}: ${JSON.stringify(v.flatten(parsed.issues))}`);
}

function readTalks(voiceSlug: string): Map<string, Talk> {
  const directory = join(TALK_DIR, voiceSlug);
  if (!existsSync(directory)) return new Map();
  return new Map(
    readdirSync(directory).map((name) => [
      name.replace(/\.json$/, ""),
      readJson(talkFile, join(directory, name)),
    ]),
  );
}

function readVoice(name: string): VoiceSource {
  const voice = readJson(voiceFile, join(VOICES_DIR, name));
  const talks = readTalks(voice.slug);
  for (const [page, talk] of talks) assertTalkFits(voice, page, talk);
  return { ...voice, talks };
}

export function readVoices(slugs: readonly string[] = []): VoiceSource[] {
  const names = slugs.length
    ? slugs.map((voiceSlug) => `${voiceSlug}.json`)
    : readdirSync(VOICES_DIR).filter((name) => name.endsWith(".json"));
  return names.map(readVoice);
}
