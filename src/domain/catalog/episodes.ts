import { and, asc, count, eq, gt, inArray, isNull, lte, or } from "drizzle-orm";
import { db } from "void/db";
import { episodes, media } from "@schema";
import { insertChunks, selectByIds, type Statement, type TitleIds } from "@/db/kernel";
import { todayUtc } from "@/shared/dates";
import type { EpisodeInput } from "@/shared/types/metadata";
import type { EpisodeRef } from "@/shared/tracking";
import type { EpisodeRecord, SeasonEpisodes, SeasonSummary } from "@/shared/catalog";

export type { EpisodeRecord, SeasonEpisodes, SeasonSummary };

export type EpisodeRuntime = {
  mediaId: string;
  seasonNumber: number;
  episodeNumber: number;
  runtime: number | null;
};

export async function episodeRuntimesByMedia(titles: TitleIds): Promise<EpisodeRuntime[]> {
  return db
    .select({
      mediaId: episodes.mediaId,
      seasonNumber: episodes.seasonNumber,
      episodeNumber: episodes.episodeNumber,
      runtime: episodes.runtime,
    })
    .from(episodes)
    .where(inArray(episodes.mediaId, titles));
}

export async function listSeasonSummaries(mediaId: string): Promise<SeasonSummary[]> {
  return db
    .select({ seasonNumber: episodes.seasonNumber, episodeCount: count() })
    .from(episodes)
    .where(eq(episodes.mediaId, mediaId))
    .groupBy(episodes.seasonNumber)
    .orderBy(asc(episodes.seasonNumber));
}

export async function listSeasonEpisodes(
  mediaId: string,
  seasonNumber: number,
): Promise<EpisodeRecord[]> {
  return db
    .select({
      seasonNumber: episodes.seasonNumber,
      episodeNumber: episodes.episodeNumber,
      name: episodes.name,
      runtime: episodes.runtime,
      airDate: episodes.airDate,
    })
    .from(episodes)
    .where(and(eq(episodes.mediaId, mediaId), eq(episodes.seasonNumber, seasonNumber)))
    .orderBy(asc(episodes.episodeNumber));
}

/** An episode with a known day on which it airs. */
export type Airing = EpisodeRef & { airDate: string };

/** The first episode of each show that has not aired yet. A show without one is absent. */
export async function nextAirings(mediaIds: readonly string[]): Promise<Map<string, Airing>> {
  const rows = await selectByIds(mediaIds, (batch) =>
    db
      .select({
        mediaId: episodes.mediaId,
        seasonNumber: episodes.seasonNumber,
        episodeNumber: episodes.episodeNumber,
        airDate: episodes.airDate,
      })
      .from(episodes)
      .where(and(inArray(episodes.mediaId, batch), gt(episodes.airDate, todayUtc())))
      .orderBy(asc(episodes.airDate), asc(episodes.seasonNumber), asc(episodes.episodeNumber)),
  );

  const next = new Map<string, Airing>();
  for (const { mediaId, airDate, ...episode } of rows) {
    if (airDate !== null && !next.has(mediaId)) next.set(mediaId, { ...episode, airDate });
  }
  return next;
}

// An episode counts as aired from its air date on, or when that date is unknown.
export async function airedEpisodeRefs(
  mediaIds: readonly string[],
): Promise<Map<string, EpisodeRef[]>> {
  const rows = await selectByIds(mediaIds, (batch) =>
    db
      .select({
        mediaId: episodes.mediaId,
        seasonNumber: episodes.seasonNumber,
        episodeNumber: episodes.episodeNumber,
      })
      .from(episodes)
      .where(
        and(
          inArray(episodes.mediaId, batch),
          or(isNull(episodes.airDate), lte(episodes.airDate, todayUtc())),
        ),
      )
      .orderBy(asc(episodes.mediaId), asc(episodes.seasonNumber), asc(episodes.episodeNumber)),
  );

  const byMedia = new Map<string, EpisodeRef[]>();
  for (const row of rows) {
    const list = byMedia.get(row.mediaId) ?? [];
    list.push({ seasonNumber: row.seasonNumber, episodeNumber: row.episodeNumber });
    byMedia.set(row.mediaId, list);
  }
  return byMedia;
}

export function mediaEpisodesWrite(mediaId: string, items: EpisodeInput[]): Statement[] {
  const now = Date.now();
  const rows = items.map((e) => ({
    id: `${mediaId}:s${e.seasonNumber}e${e.episodeNumber}`,
    mediaId,
    seasonNumber: e.seasonNumber,
    episodeNumber: e.episodeNumber,
    name: e.name,
    runtime: e.runtime,
    airDate: e.airDate,
    createdAt: now,
    updatedAt: now,
  }));

  return [
    db.delete(episodes).where(eq(episodes.mediaId, mediaId)),
    ...insertChunks(rows, (part) => db.insert(episodes).values(part)),
  ];
}

export function markEpisodesFreshWrite(mediaId: string, episodesDigest: string): Statement[] {
  const now = Date.now();
  return [
    db
      .update(media)
      .set({ episodesHydratedAt: now, episodesError: null, episodesDigest, updatedAt: now })
      .where(eq(media.id, mediaId)),
  ];
}

export function markEpisodesFailedWrite(mediaId: string, error: string): Statement[] {
  const now = Date.now();
  return [
    db.update(media).set({ episodesError: error, updatedAt: now }).where(eq(media.id, mediaId)),
  ];
}
