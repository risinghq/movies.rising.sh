// The formats of db/voices/<voice>.json, and of the files with the same name in
// db/voices/starts and db/voices/guests, and of db/voices/talk/<voice>/<post>.json.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as v from "valibot";
import { wordsOf } from "../src/shared/spoken-words";
import { peopleIn } from "./voice-people";

const VOICES_DIR = "db/voices";
const TALK_DIR = join(VOICES_DIR, "talk");
const GUESTS_DIR = join(VOICES_DIR, "guests");
const STARTS_DIR = join(VOICES_DIR, "starts");

const slug = v.pipe(v.string(), v.regex(/^[a-z0-9-]+$/));
const seconds = v.pipe(v.number(), v.integer(), v.minValue(0));
const titleKey = v.pipe(v.string(), v.regex(/^(?:movie|show):\d+$/));

const personFields = {
  /** The name on TMDB, since it is part of their page's address. */
  name: v.string(),
  /** Other ways the posts write the name, such as the first name alone. */
  aliases: v.optional(v.array(v.string()), []),
  /** An image we uploaded, or with a slash first the path of one on TMDB. */
  face: v.nullable(v.pipe(v.string(), v.regex(/^(?:[a-z0-9-]+|\/[A-Za-z0-9]+)\.jpg$/))),
  personTmdbId: v.number(),
};

const voiceFile = v.strictObject({
  slug,
  name: v.string(),
  kind: v.picklist(["show", "person"]),
  about: v.string(),
  url: v.pipe(v.string(), v.url()),
  language: v.string(),
  personTmdbId: v.optional(v.number()),
  /**
   * Gives each post a page. Without it, only a post with quotes to hear has one.
   * The address comes from the post's title, so changing a title moves its page.
   */
  postPages: v.optional(v.boolean(), false),
  /** Who speaks on a show. */
  hosts: v.optional(v.array(v.strictObject({ slug, ...personFields })), []),
  /** The films and shows its people made, the newest first. */
  made: v.optional(v.array(titleKey), []),
  /** Every title above and in the posts, by "movie:603". */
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

/**
 * The guests who are on TMDB, whom the voice's posts name in `featuring`. The
 * best known is first. A person writes the order, since no count of episodes,
 * votes or views gives it.
 */
const guestsFile = v.array(
  v.strictObject({
    /** Set for a guest whom a quote names. */
    slug: v.optional(slug),
    ...personFields,
    /** Their work in a few words, such as "director, Deadpool". */
    knownFor: v.string(),
  }),
);

/**
 * The second at which each title comes up in a post, by the post's address. A
 * program reads these from the videos, so they stay out of the voice's file.
 */
const startsFile = v.record(v.pipe(v.string(), v.url()), v.record(titleKey, seconds));

/** What one person says without a break in a clip. */
const talkLine = v.pipe(
  v.strictObject({
    /** Null when it is unclear who talks. */
    host: v.nullable(slug),
    /** Set once someone listened and could not tell. */
    unclear: v.optional(v.boolean()),
    /** The part of the clip that is quoted. The other lines are around it. */
    main: v.optional(v.boolean(), false),
    /** Word for word, without stutters. */
    text: v.string(),
    /** The second of the clip at which each word starts. */
    starts: v.array(v.pipe(v.number(), v.minValue(0))),
  }),
  v.check((line) => wordsOf(line.text).length === line.starts.length, "a word lacks its start"),
);

/** What is said in one post. The file is named after the post's page. */
const talkFile = v.strictObject({
  durationSeconds: seconds,
  /** The hosts who were there, for a post that does not say it in `featuring`. */
  hosts: v.optional(v.array(slug), []),
  /** In the order they play, which is chosen by hand for each title. */
  quotes: v.array(
    v.strictObject({
      title: titleKey,
      /** What a reader needs to know first, in the voice's language. */
      context: v.optional(v.string()),
      /** The audio file's name, without its extension. */
      clip: slug,
      startsAtSeconds: seconds,
      /** How loud the clip is, as a digit for each tenth of a second. */
      loudness: v.pipe(v.string(), v.regex(/^\d+$/)),
      lines: v.pipe(
        v.array(talkLine),
        v.check((lines) => lines.some((line) => line.main), "no line is the main one"),
      ),
    }),
  ),
});

type VoiceFile = v.InferOutput<typeof voiceFile>;
type Starts = v.InferOutput<typeof startsFile>;
export type Talk = v.InferOutput<typeof talkFile>;
export type Post = VoiceFile["posts"][number];
type NamedGuest = v.InferOutput<typeof guestsFile>[number];
/** A host or a guest. */
export type NamedPerson = Omit<NamedGuest, "knownFor">;
/** A voice with its guests, and the talk of its posts by the post's page. */
export type VoiceSource = VoiceFile & {
  guests: readonly NamedGuest[];
  talks: ReadonlyMap<string, Talk>;
};

/** The last part of a post's address on the site. */
function addressOf(post: Post): string {
  return post.title
    .normalize("NFD")
    .replace(/\p{Mark}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** The address of a post that has a page. */
export function pageSlug(voice: VoiceSource, post: Post): string | null {
  const address = addressOf(post);
  return voice.postPages || voice.talks.has(address) ? address : null;
}

/** Everyone a quote of this voice can name. */
export function speakersOf(voice: Pick<VoiceSource, "hosts" | "guests">) {
  return [...voice.hosts, ...voice.guests].flatMap((person) =>
    person.slug ? { ...person, slug: person.slug } : [],
  );
}

/** Two posts with one address are a wrong link: each post is its own video. */
function assertOwnAddresses(voice: VoiceFile) {
  const urls = voice.posts.map((post) => post.url);
  const shared = urls.find((url, index) => urls.indexOf(url) !== index);
  if (shared) throw new Error(`${voice.slug}: two posts have the address ${shared}`);
}

function assertMadeFits(voice: VoiceFile) {
  const stray = voice.made.find((title) => !voice.titles[title]);
  if (stray) throw new Error(`${voice.slug}: made has ${stray}, which titles lacks`);
}

function assertStartsFit(voice: VoiceFile, starts: Starts) {
  const posts = new Map(voice.posts.map((post) => [post.url, post]));

  for (const [url, found] of Object.entries(starts)) {
    const mentions = posts.get(url)?.mentions ?? [];
    const open = new Set(
      mentions.filter((mention) => mention.startsAtSeconds === undefined).map(({ title }) => title),
    );
    const stray = Object.keys(found).find((title) => !open.has(title));
    if (stray) throw new Error(`${voice.slug}: ${url} has no open start for ${stray}`);
  }
}

function withStarts(voice: VoiceFile, starts: Starts): VoiceFile {
  const posts = voice.posts.map((post) => ({
    ...post,
    mentions: post.mentions.map((mention) => ({
      ...mention,
      startsAtSeconds: mention.startsAtSeconds ?? starts[post.url]?.[mention.title],
    })),
  }));
  return { ...voice, posts };
}

/** Two people under one name would send a link to the wrong one. */
function assertGuestsFit(voice: VoiceFile, guests: readonly NamedPerson[]) {
  const people = [...voice.hosts, ...guests];
  const names = people.flatMap((person) => [person.name, ...person.aliases]);
  const shared = names.find((name, index) => names.indexOf(name) !== index);
  if (shared) throw new Error(`${voice.slug}: two people are called ${shared}`);

  const named = new Set(voice.posts.flatMap((post) => peopleIn(post.featuring ?? "", people)));
  const absent = guests.find((guest) => !named.has(guest));
  if (absent) throw new Error(`${voice.slug}: no post names the guest ${absent.name}`);
}

function assertTalkFits(
  voice: VoiceFile,
  guests: readonly NamedPerson[],
  page: string,
  talk: Talk,
) {
  const post = voice.posts.find((candidate) => addressOf(candidate) === page);
  if (!post) throw new Error(`${voice.slug}: no post has the page ${page}`);

  const titles = new Set(post.mentions.map((mention) => mention.title));
  const stray = talk.quotes.find((quote) => !titles.has(quote.title));
  if (stray) throw new Error(`${page}: ${stray.clip} is about a title the post does not mention`);

  const known = new Set(speakersOf({ hosts: voice.hosts, guests }).map((person) => person.slug));
  const named = talk.quotes.flatMap(({ lines }) => lines.flatMap((line) => line.host ?? []));
  const stranger = [...talk.hosts, ...named].find((slug) => !known.has(slug));
  if (stranger) throw new Error(`${page}: nobody in ${voice.slug} has the slug ${stranger}`);
}

function readJson<Schema extends v.GenericSchema>(schema: Schema, path: string) {
  const parsed = v.safeParse(schema, JSON.parse(readFileSync(path, "utf8")));
  if (parsed.success) return parsed.output;
  throw new Error(`${path}: ${JSON.stringify(v.flatten(parsed.issues))}`);
}

function readStarts(voiceSlug: string): Starts {
  const path = join(STARTS_DIR, `${voiceSlug}.json`);
  return existsSync(path) ? readJson(startsFile, path) : {};
}

function readGuests(voiceSlug: string): NamedGuest[] {
  const path = join(GUESTS_DIR, `${voiceSlug}.json`);
  return existsSync(path) ? readJson(guestsFile, path) : [];
}

/** Where the talk of a post is kept. */
export function talkPath(voiceSlug: string, page: string): string {
  return join(TALK_DIR, voiceSlug, `${page}.json`);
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
  assertOwnAddresses(voice);
  assertMadeFits(voice);

  const starts = readStarts(voice.slug);
  assertStartsFit(voice, starts);

  const guests = readGuests(voice.slug);
  assertGuestsFit(voice, guests);

  const talks = readTalks(voice.slug);
  for (const [page, talk] of talks) assertTalkFits(voice, guests, page, talk);

  return { ...withStarts(voice, starts), guests, talks };
}

export function readVoices(slugs: readonly string[] = []): VoiceSource[] {
  const names = slugs.length
    ? slugs.map((voiceSlug) => `${voiceSlug}.json`)
    : readdirSync(VOICES_DIR).filter((name) => name.endsWith(".json"));
  return names.map(readVoice);
}
