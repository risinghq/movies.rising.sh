// The SQL that loads one voice.
import { slugify } from "../src/shared/slug";
import { deleteWhere, insertRows } from "./sql";
import { pageSlug, type Post, type Talk, type VoiceSource } from "./voice-file";

const COVER_POSTERS = 4;

const mediaIdOf = (key: string) => `tmdb:${key}`;

// A title the catalogue lacks becomes a "known" row, which is never refreshed
// in the background. A title it holds keeps its data and only gains what the
// row is missing.
function titleStatements(voice: VoiceSource, now: number): string[] {
  const rows = Object.entries(voice.titles).map(([key, title]) => {
    const [mediaType, id] = key.split(":");
    const tmdbId = Number(id);
    return {
      id: mediaIdOf(key),
      media_type: mediaType,
      tmdb_id: tmdbId,
      slug: slugify(title.title, tmdbId),
      title: title.title,
      release_date: title.releaseDate,
      poster_path: title.posterPath,
      tier: "known",
      created_at: now,
      updated_at: now,
    };
  });
  return insertRows(
    "media",
    rows,
    `ON CONFLICT (media_type, tmdb_id) DO UPDATE SET
      poster_path = coalesce(media.poster_path, excluded.poster_path),
      release_date = coalesce(media.release_date, excluded.release_date)
      WHERE media.poster_path IS NULL OR media.release_date IS NULL`,
  );
}

// A post's page shows a summary of each title its hosts talk about. Only the
// indexed tier gets one, from the job that refreshes details.
function indexTalkedTitles(voice: VoiceSource): string[] {
  const keys = new Set(
    [...voice.talks.values()].flatMap((talk) => talk.quotes.map(({ title }) => title)),
  );
  return [...keys].map(
    (key) => `UPDATE media SET tier = 'indexed' WHERE id = '${mediaIdOf(key)}' AND tier = 'known'`,
  );
}

function coverPosters(voice: VoiceSource): string[] {
  const keys = new Set(voice.posts.flatMap((post) => post.mentions.map(({ title }) => title)));
  return [...keys].flatMap((key) => voice.titles[key]?.posterPath ?? []).slice(0, COVER_POSTERS);
}

type QuoteSource = Pick<Talk["quotes"][number], "title" | "text"> & Partial<Talk["quotes"][number]>;

function ownQuotes(post: Post): QuoteSource[] {
  return post.mentions.flatMap(({ title, quote }) => (quote ? [{ title, text: quote }] : []));
}

function quotesInOrder(post: Post, talk: Talk | undefined): QuoteSource[] {
  if (!talk) return ownQuotes(post);
  return talk.quotes.toSorted((a, b) => a.startsAtSeconds - b.startsAtSeconds);
}

function quoteRow(quote: QuoteSource, postId: string, position: number) {
  return {
    post_id: postId,
    position,
    media_id: mediaIdOf(quote.title),
    host_slug: quote.host,
    text: quote.text,
    context: quote.context,
    clip: quote.clip,
    starts_at_seconds: quote.startsAtSeconds,
    before: JSON.stringify(quote.before ?? []),
    after: JSON.stringify(quote.after ?? []),
  };
}

function postRow(voice: VoiceSource, post: Post, position: number, talk: Talk | undefined) {
  return {
    id: `${voice.slug}:${position}`,
    voice_slug: voice.slug,
    position,
    slug: pageSlug(voice, post),
    title: post.title,
    url: post.url,
    published_by: post.publishedBy,
    published_on: post.publishedOn,
    featuring: post.featuring,
    duration_seconds: talk?.durationSeconds,
    host_slugs: JSON.stringify(talk?.hosts ?? []),
  };
}

function mentionRows(post: Post, postId: string) {
  return post.mentions.map((mention, position) => ({
    post_id: postId,
    media_id: mediaIdOf(mention.title),
    position,
    starts_at_seconds: mention.startsAtSeconds,
  }));
}

/** Replaces everything the database holds for this voice. */
export function voiceStatements(voice: VoiceSource, now: number): string[] {
  const talkOf = (post: Post) => voice.talks.get(pageSlug(voice, post) ?? "");
  const posts = voice.posts.map((post, index) => postRow(voice, post, index, talkOf(post)));
  const mentions = voice.posts.flatMap((post, index) => mentionRows(post, posts[index].id));
  const quotes = voice.posts.flatMap((post, index) =>
    quotesInOrder(post, talkOf(post)).map((quote, position) =>
      quoteRow(quote, posts[index].id, position),
    ),
  );
  const row = {
    slug: voice.slug,
    name: voice.name,
    kind: voice.kind,
    about: voice.about,
    url: voice.url,
    language: voice.language,
    person_tmdb_id: voice.personTmdbId,
    post_count: posts.length,
    title_count: new Set(mentions.map((mention) => mention.media_id)).size,
    poster_paths: JSON.stringify(coverPosters(voice)),
    hosts: JSON.stringify(voice.hosts),
  };
  return [
    ...titleStatements(voice, now),
    ...indexTalkedTitles(voice),
    deleteWhere("voices", "slug", voice.slug),
    ...insertRows("voices", [row]),
    ...insertRows("posts", posts),
    ...insertRows("mentions", mentions),
    ...insertRows("quotes", quotes),
  ];
}
