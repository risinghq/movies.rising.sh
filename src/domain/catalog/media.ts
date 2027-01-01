import { and, desc, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "void/db";
import { media } from "@schema";
import { insertChunks, selectByIds, type Statement } from "@/db/kernel";
import { slugify } from "@/shared/slug";
import type { MediaDetailScalars } from "@/shared/types/metadata";
import { attempt, err, ok, type Result } from "@/result";
import type { TrackingError } from "@/domain/errors";

export type MediaType = "movie" | "show";

// An indexed title keeps fresh credits and episodes: a person asked for it. A
// known title keeps what it holds and is never refreshed in the background.
export type MediaTier = "indexed" | "known";

export type MediaRecord = typeof media.$inferSelect;

export type UpsertMediaInput = {
  mediaType: MediaType;
  tmdbId: number;
  title: string;
  slug: string;
  originalTitle?: string | null;
  overview?: string | null;
  posterPath?: string | null;
  backdropPath?: string | null;
  releaseDate?: string | null;
  seasonCount?: number | null;
  episodeCount?: number | null;
  voteAverage?: number | null;
  voteCount?: number | null;
  popularity?: number | null;
};

export function toMediaId(mediaType: MediaType, tmdbId: number) {
  return `tmdb:${mediaType}:${tmdbId}`;
}

export async function findMedia(mediaId: string): Promise<Result<MediaRecord, TrackingError>> {
  const rows = await attempt(
    db.select().from(media).where(eq(media.id, mediaId)).limit(1),
    (cause): TrackingError => ({ kind: "persistence_failed", cause }),
  );
  if (!rows.ok) return rows;
  const record = rows.value[0];
  return record ? ok(record) : err({ kind: "media_not_found", mediaId });
}

export async function findMediaBySlug(slug: string): Promise<MediaRecord | null> {
  const rows = await db.select().from(media).where(eq(media.slug, slug)).limit(1);
  return rows[0] ?? null;
}

export async function promoteMedia(mediaId: string): Promise<void> {
  await db
    .update(media)
    .set({ tier: "indexed" })
    .where(and(eq(media.id, mediaId), eq(media.tier, "known")));
}

// A substring match reads every row it is given, so only the indexed tier is
// searched. TMDB's own search finds the known titles. It uses instr because D1
// rejects a LIKE pattern over 50 bytes, which a long title exceeds.
export async function searchLocalMedia(query: string, limit = 20) {
  const safeLimit = Math.min(Math.max(limit, 1), 50);
  const q = query.trim();
  const contains = (column: typeof media.title | typeof media.originalTitle) =>
    sql`instr(lower(${column}), lower(${q})) > 0`;

  return db
    .select()
    .from(media)
    .where(and(eq(media.tier, "indexed"), or(contains(media.title), contains(media.originalTitle))))
    .orderBy(desc(media.popularity))
    .limit(safeLimit);
}

// Reconcile candidates, most-popular first. Failed rows reappear until refreshed.
export async function listMediaNeedingDetails(
  ttlMs: number,
  limit: number,
): Promise<MediaRecord[]> {
  const cutoff = Date.now() - ttlMs;
  return db
    .select()
    .from(media)
    .where(
      and(
        eq(media.tier, "indexed"),
        or(isNull(media.detailsHydratedAt), lt(media.detailsHydratedAt, cutoff)),
      ),
    )
    .orderBy(desc(media.popularity))
    .limit(limit);
}

export async function listIndexedSlugs(limit: number): Promise<string[]> {
  const rows = await db
    .select({ slug: media.slug })
    .from(media)
    .where(eq(media.tier, "indexed"))
    .orderBy(desc(media.popularity))
    .limit(limit);
  return rows.map((row) => row.slug);
}

/** What a poster needs, for each of these ids that the catalogue holds. */
export async function listTitles(mediaIds: readonly string[]) {
  return selectByIds(mediaIds, (batch) =>
    db
      .select({
        id: media.id,
        slug: media.slug,
        title: media.title,
        posterPath: media.posterPath,
        releaseDate: media.releaseDate,
      })
      .from(media)
      .where(inArray(media.id, batch)),
  );
}

export async function findMediaByTmdbIds(items: Array<{ mediaType: MediaType; tmdbId: number }>) {
  if (items.length === 0) return [];

  // `inArray` binds one parameter per id and a prolific person's filmography can
  // carry hundreds, so chunk each media-type's id list under the D1 cap.
  const byType = new Map<MediaType, number[]>();
  for (const item of items) {
    const list = byType.get(item.mediaType) ?? [];
    list.push(item.tmdbId);
    byType.set(item.mediaType, list);
  }

  const perType = await Promise.all(
    [...byType].map(([mediaType, ids]) =>
      selectByIds(ids, (batch) =>
        db
          .select()
          .from(media)
          .where(and(eq(media.mediaType, mediaType), inArray(media.tmdbId, batch))),
      ),
    ),
  );
  return perType.flat();
}

export async function upsertMediaFromTmdb(input: UpsertMediaInput) {
  const now = Date.now();
  const id = toMediaId(input.mediaType, input.tmdbId);

  await db
    .insert(media)
    .values({
      id,
      mediaType: input.mediaType,
      tmdbId: input.tmdbId,
      slug: input.slug,
      title: input.title,
      originalTitle: input.originalTitle ?? input.title,
      overview: input.overview ?? null,
      posterPath: input.posterPath ?? null,
      backdropPath: input.backdropPath ?? null,
      releaseDate: input.releaseDate ?? null,
      seasonCount: input.seasonCount ?? null,
      episodeCount: input.episodeCount ?? null,
      voteAverage: input.voteAverage ?? null,
      voteCount: input.voteCount ?? null,
      popularity: input.popularity ?? null,
      tier: "indexed",
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [media.mediaType, media.tmdbId],
      set: {
        mediaType: input.mediaType,
        slug: input.slug,
        title: input.title,
        originalTitle: input.originalTitle ?? input.title,
        overview: input.overview ?? null,
        posterPath: input.posterPath ?? null,
        backdropPath: input.backdropPath ?? null,
        releaseDate: input.releaseDate ?? null,
        seasonCount: input.seasonCount ?? null,
        episodeCount: input.episodeCount ?? null,
        voteAverage: input.voteAverage ?? null,
        voteCount: input.voteCount ?? null,
        popularity: input.popularity ?? null,
        tier: "indexed",
        updatedAt: now,
      },
    });

  return id;
}

// Inserts a bare stub for each title the catalog lacks. A title already in the
// catalog keeps its data. Hydration fills the stubs in later.
export function mediaStubsWrite(
  refs: readonly { mediaType: MediaType; tmdbId: number; title: string }[],
): Statement[] {
  const now = Date.now();
  const rows = refs.map((ref) => ({
    id: toMediaId(ref.mediaType, ref.tmdbId),
    mediaType: ref.mediaType,
    tmdbId: ref.tmdbId,
    slug: slugify(ref.title, ref.tmdbId),
    title: ref.title,
    tier: "indexed" as const,
    createdAt: now,
    updatedAt: now,
  }));
  return insertChunks(rows, (part) => db.insert(media).values(part).onConflictDoNothing());
}

// One statement writes the scalars, stamps the freshness marker and clears any
// prior error, so the marker can never land without its data.
export function mediaScalarsWrite(
  mediaId: string,
  scalars: MediaDetailScalars,
  detailsDigest: string,
): Statement[] {
  const now = Date.now();
  return [
    db
      .update(media)
      .set({
        title: scalars.title,
        originalTitle: scalars.originalTitle,
        overview: scalars.overview,
        tagline: scalars.tagline,
        posterPath: scalars.posterPath,
        backdropPath: scalars.backdropPath,
        releaseDate: scalars.releaseDate,
        lastAirDate: scalars.lastAirDate,
        runtime: scalars.runtime,
        seasonCount: scalars.seasonCount,
        episodeCount: scalars.episodeCount,
        status: scalars.status as MediaRecord["status"],
        inProduction: scalars.inProduction,
        originalLanguage: scalars.originalLanguage,
        certification: scalars.certification,
        imdbId: scalars.imdbId,
        voteAverage: scalars.voteAverage,
        voteCount: scalars.voteCount,
        popularity: scalars.popularity,
        detailsHydratedAt: now,
        detailsError: null,
        detailsDigest,
        updatedAt: now,
      })
      .where(eq(media.id, mediaId)),
  ];
}

// A title that TMDB deleted keeps its stored details and is asked for again only
// after the TTL, like any other title.
export function markDetailsGoneWrite(mediaId: string, error: string): Statement[] {
  const now = Date.now();
  return [
    db
      .update(media)
      .set({ detailsHydratedAt: now, detailsError: error, updatedAt: now })
      .where(eq(media.id, mediaId)),
  ];
}

export function markDetailsFailedWrite(mediaId: string, error: string): Statement[] {
  const now = Date.now();
  return [
    db.update(media).set({ detailsError: error, updatedAt: now }).where(eq(media.id, mediaId)),
  ];
}
