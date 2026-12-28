import { and, asc, desc, eq, exists, inArray, isNotNull, lt, sql } from "drizzle-orm";
import { db } from "void/db";
import { libraryEntries, media, mentions, posts, quotes, voices, watchEvents } from "@schema";
import { selectByIds } from "@/db/kernel";
import { listTitleQuotes } from "./quotes";

export type Voice = typeof voices.$inferSelect;
export type Post = typeof posts.$inferSelect;

// A film can come up in many episodes of one show. This keeps the talk tab a page.
const TALK_LIMIT = 100;

export async function listVoices(): Promise<Voice[]> {
  return db.select().from(voices).orderBy(desc(voices.titleCount), asc(voices.name));
}

export async function findVoice(slug: string): Promise<Voice | null> {
  const rows = await db.select().from(voices).where(eq(voices.slug, slug)).limit(1);
  return rows[0] ?? null;
}

/** What a person is to a voice, the closest first. */
const VOICE_ROLES = ["author", "host", "guest"] as const;

/** The voice a person has of their own, or else the show they host, or came to as a guest. */
export async function findVoiceOfPerson(personTmdbId: number) {
  const isIn = (people: typeof voices.hosts | typeof voices.guests) => sql`exists (
    select 1 from json_each(${people}) as person
    where person.value ->> 'personTmdbId' = ${personTmdbId}
  )`;
  const role = sql<(typeof VOICE_ROLES)[number] | null>`case
    when ${voices.personTmdbId} = ${personTmdbId} then 'author'
    when ${isIn(voices.hosts)} then 'host'
    when ${isIn(voices.guests)} then 'guest'
  end`;

  const rows = await db
    .select({ voice: voices, role })
    .from(voices)
    .where(isNotNull(role))
    .orderBy(asc(voices.slug));
  return VOICE_ROLES.flatMap((wanted) => rows.find((row) => row.role === wanted) ?? [])[0] ?? null;
}

/** Titles that more than one voice came to, the one with the most voices first. */
export async function listSharedTitles(limit: number) {
  const voiceCount = sql`count(distinct ${posts.voiceSlug})`;
  const episodeCount = sql<number>`count(distinct ${posts.id})`;
  const rows = await db
    .select({
      slug: media.slug,
      title: media.title,
      posterPath: media.posterPath,
      episodeCount,
      voices: sql<string>`json_group_array(distinct ${voices.name})`,
    })
    .from(mentions)
    .innerJoin(posts, eq(mentions.postId, posts.id))
    .innerJoin(voices, eq(posts.voiceSlug, voices.slug))
    .innerJoin(media, eq(mentions.mediaId, media.id))
    .where(isNotNull(media.posterPath))
    .groupBy(media.id)
    .having(sql`${voiceCount} > 1`)
    .orderBy(desc(voiceCount), desc(episodeCount), asc(media.title))
    .limit(limit);
  return rows.map((row) => ({ ...row, voices: JSON.parse(row.voices) as string[] }));
}

export type SharedTitle = Awaited<ReturnType<typeof listSharedTitles>>[number];

/** The films and shows a voice came to last, each once. */
export async function listNewestTitles(voiceSlug: string, limit: number) {
  // Newer posts repeat few titles, so this many posts fill the list without
  // reading every mention of a long show.
  const newestPosts = limit * 4;
  const rows = await db
    .select({
      mediaId: media.id,
      slug: media.slug,
      title: media.title,
      posterPath: media.posterPath,
      releaseDate: media.releaseDate,
    })
    .from(posts)
    .innerJoin(mentions, eq(mentions.postId, posts.id))
    .innerJoin(media, eq(mentions.mediaId, media.id))
    .where(
      and(
        eq(posts.voiceSlug, voiceSlug),
        lt(posts.position, newestPosts),
        isNotNull(media.posterPath),
      ),
    )
    .groupBy(media.id)
    // One number for both positions, so that the place within a post is the one
    // in the newest post. No post has a thousand titles.
    .orderBy(sql`min(${posts.position} * 1000 + ${mentions.position})`)
    .limit(limit);
  return rows.flatMap(({ posterPath, ...title }) => (posterPath ? { ...title, posterPath } : []));
}

export async function listPosts(
  voiceSlug: string,
  page: { limit: number; offset: number },
): Promise<Post[]> {
  return db
    .select()
    .from(posts)
    .where(eq(posts.voiceSlug, voiceSlug))
    .orderBy(asc(posts.position))
    .limit(page.limit)
    .offset(page.offset);
}

export async function findPost(voiceSlug: string, slug: string): Promise<Post | null> {
  const rows = await db
    .select()
    .from(posts)
    .where(and(eq(posts.voiceSlug, voiceSlug), eq(posts.slug, slug)))
    .limit(1);
  return rows[0] ?? null;
}

const isQuoted = exists(
  db
    .select({ one: sql`1` })
    .from(quotes)
    .where(eq(quotes.postId, posts.id)),
);

/** Posts with a quote and the voice of each, newest first. */
export async function listQuotedPosts(page: { voiceSlug?: string; limit: number; offset: number }) {
  return db
    .select({ post: posts, voice: voices })
    .from(posts)
    .innerJoin(voices, eq(posts.voiceSlug, voices.slug))
    .where(and(isQuoted, page.voiceSlug ? eq(posts.voiceSlug, page.voiceSlug) : undefined))
    .orderBy(desc(posts.publishedOn), asc(posts.position))
    .limit(page.limit)
    .offset(page.offset);
}

export async function countQuotedPosts(voiceSlug: string): Promise<number> {
  return db.$count(posts, and(isQuoted, eq(posts.voiceSlug, voiceSlug)));
}

/** The address of every post that has a page. */
export async function listPostPaths(): Promise<string[]> {
  const rows = await db
    .select({ voiceSlug: posts.voiceSlug, slug: posts.slug })
    .from(posts)
    .where(isNotNull(posts.slug))
    .orderBy(asc(posts.voiceSlug), asc(posts.position));
  return rows.map(({ voiceSlug, slug }) => `/voices/${voiceSlug}/${slug}`);
}

export async function listPostsByIds(ids: readonly string[]): Promise<Post[]> {
  const rows = await selectByIds(ids, (batch) =>
    db.select().from(posts).where(inArray(posts.id, batch)),
  );
  return rows.sort((a, b) => a.position - b.position);
}

export async function listPostTitles(postIds: readonly string[]) {
  const rows = await selectByIds(postIds, (batch) =>
    db
      .select({
        postId: mentions.postId,
        position: mentions.position,
        startsAtSeconds: mentions.startsAtSeconds,
        mediaId: media.id,
        mediaType: media.mediaType,
        tmdbId: media.tmdbId,
        title: media.title,
        slug: media.slug,
        posterPath: media.posterPath,
        backdropPath: media.backdropPath,
        releaseDate: media.releaseDate,
        voteAverage: media.voteAverage,
        overview: media.overview,
      })
      .from(mentions)
      .innerJoin(media, eq(mentions.mediaId, media.id))
      .where(inArray(mentions.postId, batch)),
  );
  return rows.sort((a, b) => a.position - b.position);
}

/** Every title of a voice, newest post first. Seen means played or completed. */
export async function listVoiceProgress(voiceSlug: string, userId: string) {
  const completed = db
    .select({ one: sql`1` })
    .from(libraryEntries)
    .where(
      and(
        eq(libraryEntries.userId, userId),
        eq(libraryEntries.mediaId, mentions.mediaId),
        eq(libraryEntries.filedStatus, "completed"),
      ),
    );
  const played = db
    .select({ one: sql`1` })
    .from(watchEvents)
    .where(and(eq(watchEvents.userId, userId), eq(watchEvents.mediaId, mentions.mediaId)));
  return db
    .select({
      postId: mentions.postId,
      mediaId: mentions.mediaId,
      seen: sql`exists ${completed} or exists ${played}`.mapWith(Boolean),
    })
    .from(posts)
    .innerJoin(mentions, eq(mentions.postId, posts.id))
    .where(eq(posts.voiceSlug, voiceSlug))
    .orderBy(asc(posts.position));
}

type QuotedMention = Awaited<ReturnType<typeof listQuotedMentions>>[number];

async function listMediaMentions(mediaId: string) {
  return db
    .select({
      voice: { slug: voices.slug, name: voices.name, language: voices.language },
      postId: posts.id,
      postSlug: posts.slug,
      postTitle: posts.title,
      url: posts.url,
      publishedBy: posts.publishedBy,
      publishedOn: posts.publishedOn,
      lineup: posts.lineup,
      startsAtSeconds: mentions.startsAtSeconds,
    })
    .from(mentions)
    .innerJoin(posts, eq(mentions.postId, posts.id))
    .innerJoin(voices, eq(posts.voiceSlug, voices.slug))
    .where(eq(mentions.mediaId, mediaId))
    .orderBy(asc(voices.name), asc(posts.position))
    .limit(TALK_LIMIT);
}

export type TalkingVoice = Awaited<ReturnType<typeof listTalk>>[number];

/** A title's mentions, the most quoted first. */
async function listQuotedMentions(mediaId: string) {
  const mediaMentions = await listMediaMentions(mediaId);
  const titleQuotes = await listTitleQuotes(
    mediaId,
    mediaMentions.map((mention) => mention.postId),
  );
  return mediaMentions
    .map((mention) => ({
      ...mention,
      quotes: titleQuotes.filter((quote) => quote.postId === mention.postId),
    }))
    .sort((a, b) => b.quotes.length - a.quotes.length);
}

const quoteCount = (group: readonly QuotedMention[]) =>
  group.reduce((count, mention) => count + mention.quotes.length, 0);

/** Who talked about a title: the most quoted voice first, then the one with the most mentions. */
export async function listTalk(mediaId: string) {
  const byVoice = new Map<string, QuotedMention[]>();
  for (const mention of await listQuotedMentions(mediaId)) {
    const group = byVoice.get(mention.voice.slug);
    if (group) group.push(mention);
    else byVoice.set(mention.voice.slug, [mention]);
  }
  return [...byVoice.values()]
    .sort((a, b) => quoteCount(b) - quoteCount(a) || b.length - a.length)
    .map((group) => ({ ...group[0].voice, mentions: group }));
}
