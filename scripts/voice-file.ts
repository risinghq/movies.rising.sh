// The format of db/voices/<slug>.json, and the SQL that loads one.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as v from "valibot";
import { slugify } from "../src/shared/slug";
import { deleteWhere, insertRows } from "./sql";

const VOICES_DIR = "db/voices";
const COVER_POSTERS = 4;

const titleKey = v.pipe(v.string(), v.regex(/^(?:movie|show):\d+$/));

const voiceFile = v.strictObject({
  slug: v.pipe(v.string(), v.regex(/^[a-z0-9-]+$/)),
  name: v.string(),
  kind: v.picklist(["show", "person"]),
  about: v.string(),
  url: v.pipe(v.string(), v.url()),
  language: v.string(),
  personTmdbId: v.optional(v.number()),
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
            quote: v.optional(v.string()),
            startsAtSeconds: v.optional(v.number()),
          }),
        ),
        v.minLength(1),
      ),
    }),
  ),
});

export type VoiceFile = v.InferOutput<typeof voiceFile>;

export function readVoiceFiles(slugs: readonly string[] = []): VoiceFile[] {
  const names = slugs.length
    ? slugs.map((slug) => `${slug}.json`)
    : readdirSync(VOICES_DIR).filter((name) => name.endsWith(".json"));
  return names.map((name) => {
    const parsed = v.safeParse(voiceFile, JSON.parse(readFileSync(join(VOICES_DIR, name), "utf8")));
    if (parsed.success) return parsed.output;
    throw new Error(`${name}: ${JSON.stringify(v.flatten(parsed.issues))}`);
  });
}

const mediaIdOf = (key: string) => `tmdb:${key}`;

// A title the catalogue lacks becomes a "known" row, which is never refreshed
// in the background. A title it holds keeps its data and only gains what the
// row is missing.
function titleStatements(voice: VoiceFile, now: number): string[] {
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

function coverPosters(voice: VoiceFile): string[] {
  const keys = new Set(voice.posts.flatMap((post) => post.mentions.map(({ title }) => title)));
  return [...keys].flatMap((key) => voice.titles[key]?.posterPath ?? []).slice(0, COVER_POSTERS);
}

/** Replaces everything the database holds for this voice. */
export function voiceStatements(voice: VoiceFile, now: number): string[] {
  const posts = voice.posts.map((post, position) => ({
    id: `${voice.slug}:${position}`,
    voice_slug: voice.slug,
    position,
    title: post.title,
    url: post.url,
    published_by: post.publishedBy,
    published_on: post.publishedOn,
    featuring: post.featuring,
  }));
  const mentions = voice.posts.flatMap((post, postPosition) =>
    post.mentions.map((mention, position) => ({
      post_id: `${voice.slug}:${postPosition}`,
      media_id: mediaIdOf(mention.title),
      position,
      quote: mention.quote,
      starts_at_seconds: mention.startsAtSeconds,
    })),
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
  };
  return [
    ...titleStatements(voice, now),
    deleteWhere("voices", "slug", voice.slug),
    ...insertRows("voices", [row]),
    ...insertRows("posts", posts),
    ...insertRows("mentions", mentions),
  ];
}
