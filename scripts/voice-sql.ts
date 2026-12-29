// The SQL that loads one voice.
import { slugify } from "../src/shared/slug";
import { deleteWhere, insertRows } from "./sql";
import {
  pageSlug,
  speakersOf,
  type NamedPerson,
  type Post,
  type Talk,
  type VoiceSource,
} from "./voice-file";
import { linkPeople, peopleIn } from "./voice-people";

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

type TalkQuote = Talk["quotes"][number];
type QuoteSource = Pick<TalkQuote, "title" | "lines"> & Partial<TalkQuote>;

/** What a person says in their own post. It has no audio, so its words have no times. */
function ownQuotes(post: Post): QuoteSource[] {
  return post.mentions.flatMap(({ title, quote }) =>
    quote ? [{ title, lines: [{ host: null, main: true, text: quote, starts: [] }] }] : [],
  );
}

function quoteRow(quote: QuoteSource, postId: string, position: number) {
  return {
    post_id: postId,
    position,
    media_id: mediaIdOf(quote.title),
    context: quote.context,
    clip: quote.clip,
    starts_at_seconds: quote.startsAtSeconds,
    loudness: quote.loudness,
    lines: JSON.stringify(quote.lines),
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
    lineup: JSON.stringify(linkPeople(post.featuring ?? "", peopleOf(voice))),
    duration_seconds: talk?.durationSeconds,
  };
}

const peopleOf = (voice: VoiceSource) => [...voice.hosts, ...voice.guests];

/** Who was in a post: the people in its text, or else the hosts its talk names. */
function presentIn(voice: VoiceSource, post: Post, talk: Talk | undefined): NamedPerson[] {
  if (post.featuring) return peopleIn(post.featuring, peopleOf(voice));
  return (talk?.hosts ?? []).flatMap(
    (slug) => voice.hosts.find((host) => host.slug === slug) ?? [],
  );
}

function appearanceRows(present: readonly NamedPerson[], postId: string) {
  return present.map((person, position) => ({
    post_id: postId,
    person_tmdb_id: person.personTmdbId,
    position,
  }));
}

const personJson = ({ name, face, personTmdbId }: NamedPerson) => ({ name, face, personTmdbId });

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
  const talkOf = (post: Post) => {
    const page = pageSlug(voice, post);
    return page === null ? undefined : voice.talks.get(page);
  };
  const posts = voice.posts.map((post, index) => postRow(voice, post, index, talkOf(post)));
  const mentions = voice.posts.flatMap((post, index) => mentionRows(post, posts[index].id));
  const present = voice.posts.map((post) => presentIn(voice, post, talkOf(post)));
  const appearances = present.flatMap((people, index) => appearanceRows(people, posts[index].id));
  // The posts go from the newest to the oldest, and so do the people in them.
  const guests = [...new Set(present.flat())].filter((person) => voice.guests.includes(person));
  const quotes = voice.posts.flatMap((post, index) =>
    (talkOf(post)?.quotes ?? ownQuotes(post)).map((quote, position) =>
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
    hosts: JSON.stringify(voice.hosts.map(personJson)),
    guests: JSON.stringify(guests.map(personJson)),
    speakers: JSON.stringify(
      speakersOf(voice).map((person) => ({ slug: person.slug, ...personJson(person) })),
    ),
    made: JSON.stringify(voice.made.map(mediaIdOf)),
  };
  return [
    ...titleStatements(voice, now),
    ...indexTalkedTitles(voice),
    deleteWhere("voices", "slug", voice.slug),
    ...insertRows("voices", [row]),
    ...insertRows("posts", posts),
    ...insertRows("appearances", appearances),
    ...insertRows("mentions", mentions),
    ...insertRows("quotes", quotes),
  ];
}
