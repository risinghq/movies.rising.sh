import { queues } from "void/queues";
import { logger } from "void/log";
import {
  fetchFilmSeries,
  fetchMovieDetail,
  fetchSeasonEpisodes,
  fetchShowDetail,
  TmdbNotFoundError,
  tmdbToken,
} from "@/integrations/tmdb";
import {
  findMedia,
  findMediaBySlug,
  listMediaNeedingDetails,
  markDetailsFailedWrite,
  markDetailsGoneWrite,
  mediaScalarsWrite,
  promoteMedia,
  type MediaRecord,
} from "@/domain/catalog/media";
import { filmSeriesWrite, leaveFilmSeriesWrite } from "@/domain/catalog/film-series";
import { personStubsWrite } from "@/domain/catalog/people";
import { mediaCreditsWrite } from "@/domain/catalog/credits";
import { mediaCompaniesWrite, mediaGenresWrite, mediaTitlesWrite } from "@/domain/catalog/metadata";
import {
  markEpisodesFailedWrite,
  markEpisodesFreshWrite,
  mediaEpisodesWrite,
} from "@/domain/catalog/episodes";
import { runBatch, type Statement } from "@/db/kernel";
import { cacheMediaBySlug } from "@/services/media-catalog";
import {
  contentDigest,
  DETAILS_TTL_MS,
  EPISODES_TTL_MS,
  hydrationState,
  summarizeCause,
} from "@/domain/hydration";
import { attempt } from "@/result";
import { chunk } from "@/shared/chunk";
import type {
  MediaDetail,
  EpisodeHydrationMessage,
  EpisodeInput,
  HydrationMessage,
} from "@/shared/types/metadata";

export type HydrationError =
  | { kind: "tmdb_unavailable"; cause: unknown }
  | { kind: "persistence_failed"; cause: unknown };

export type HydrationOutcome =
  | { ok: true; skipped: boolean }
  | { ok: false; error: HydrationError };

async function hydrateMediaDetails(item: MediaRecord): Promise<HydrationOutcome> {
  if (!tmdbToken()) return { ok: true, skipped: true };
  if (hydrationState(item.detailsHydratedAt, item.detailsError, DETAILS_TTL_MS) === "fresh") {
    return { ok: true, skipped: true };
  }

  const fetched = await attempt(
    item.mediaType === "movie" ? fetchMovieDetail(item.tmdbId) : fetchShowDetail(item.tmdbId),
    (cause): HydrationError => ({ kind: "tmdb_unavailable", cause }),
  );
  if (!fetched.ok) {
    const { cause } = fetched.error;
    if (cause instanceof TmdbNotFoundError) {
      await recordFailure(markDetailsGoneWrite(item.id, cause.message));
      return { ok: true, skipped: true };
    }

    await recordFailure(markDetailsFailedWrite(item.id, summarizeCause(cause)));
    return { ok: false, error: fetched.error };
  }

  const detail = fetched.value;
  const digest = await contentDigest(relationsOf(detail));
  const unchanged = digest === item.detailsDigest;
  const seriesWrites = await filmSeriesWrites(item, detail.seriesTmdbId);
  const written = await attempt(
    (async () =>
      runBatch([
        ...mediaScalarsWrite(item.id, detail.scalars, digest),
        ...(unchanged ? [] : await relationWrites(item.id, detail)),
        ...seriesWrites,
      ]))(),
    (cause): HydrationError => ({ kind: "persistence_failed", cause }),
  );
  if (!written.ok) return { ok: false, error: written.error };

  if (
    item.mediaType === "show" &&
    detail.seasonNumbers.length > 0 &&
    hydrationState(item.episodesHydratedAt, item.episodesError, EPISODES_TTL_MS) !== "fresh"
  ) {
    await enqueue({
      kind: "media-episodes",
      mediaId: item.id,
      tmdbId: item.tmdbId,
      seasonNumbers: detail.seasonNumbers,
    });
  }
  return { ok: true, skipped: false };
}

// The series is a second fetch. When it fails the title keeps the series it has,
// and its next refresh asks again.
async function filmSeriesWrites(
  item: MediaRecord,
  seriesTmdbId: number | null,
): Promise<Statement[]> {
  if (seriesTmdbId === null) return leaveFilmSeriesWrite(item.id);

  const series = await attempt(fetchFilmSeries(seriesTmdbId), (cause) => cause);
  if (series.ok) return filmSeriesWrite(series.value);
  logger.warn("film series fetch failed", { mediaId: item.id, cause: series.error });
  return [];
}

// Everything a title links to. Person popularity drifts between fetches and a
// person's own page refreshes it, so it stays out of the digest.
function relationsOf(detail: MediaDetail) {
  const people = detail.people.map(({ popularity: _popularity, ...person }) => person);
  return {
    people,
    cast: detail.cast,
    crew: detail.crew,
    genres: detail.genres,
    companies: detail.companies,
    titles: detail.titles,
  };
}

async function relationWrites(mediaId: string, detail: MediaDetail): Promise<Statement[]> {
  return [
    ...personStubsWrite(detail.people),
    ...(await mediaCreditsWrite(mediaId, detail.cast, detail.crew)),
    ...mediaGenresWrite(mediaId, detail.genres),
    ...mediaCompaniesWrite(mediaId, detail.companies),
    ...mediaTitlesWrite(mediaId, detail.titles),
  ];
}

async function hydrateMediaEpisodes(msg: EpisodeHydrationMessage): Promise<HydrationOutcome> {
  if (!tmdbToken()) return { ok: true, skipped: true };

  const fetched = await attempt(
    (async () => {
      const all: EpisodeInput[] = [];
      for (const seasonNumber of msg.seasonNumbers) {
        all.push(...(await fetchSeasonEpisodes(msg.tmdbId, seasonNumber)));
      }
      return all;
    })(),
    (cause): HydrationError => ({ kind: "tmdb_unavailable", cause }),
  );
  if (!fetched.ok) {
    await recordFailure(markEpisodesFailedWrite(msg.mediaId, summarizeCause(fetched.error.cause)));
    return { ok: false, error: fetched.error };
  }

  const digest = await contentDigest(fetched.value);
  const stored = await findMedia(msg.mediaId);
  const unchanged = stored.ok && stored.value.episodesDigest === digest;
  const written = await attempt(
    runBatch([
      ...(unchanged ? [] : mediaEpisodesWrite(msg.mediaId, fetched.value)),
      ...markEpisodesFreshWrite(msg.mediaId, digest),
    ]),
    (cause): HydrationError => ({ kind: "persistence_failed", cause }),
  );
  return written.ok ? { ok: true, skipped: false } : { ok: false, error: written.error };
}

// Unknown slugs return null so callers can choose their not-found response.
// Only a signed-in viewer may add a title to the catalog, promote it to the
// indexed tier or hydrate a stub. An
// anonymous view reads what is stored, so a crawler cannot make us write rows
// or spend TMDB calls: D1 bills every row written and a crawler follows every
// link.
export async function loadMedia(
  slug: string,
  viewer: { canIngest: boolean },
): Promise<MediaRecord | null> {
  const stored = await findMediaBySlug(slug);
  if (!viewer.canIngest) return stored;

  const found = stored ?? (await cacheFromSlug(slug));
  if (!found) return null;
  if (found.tier === "known") await promoteMedia(found.id);
  return ensureMediaDetails(found);
}

async function cacheFromSlug(slug: string): Promise<MediaRecord | null> {
  const mediaId = await cacheMediaBySlug(slug);
  if (!mediaId) return null;
  const cached = await findMedia(mediaId);
  return cached.ok ? cached.value : null;
}

async function ensureMediaDetails(item: MediaRecord): Promise<MediaRecord> {
  if (hydrationState(item.detailsHydratedAt, item.detailsError, DETAILS_TTL_MS) !== "stub") {
    return item;
  }

  const outcome = await hydrateMediaDetails(item);
  if (!outcome.ok) {
    logger.warn("media details hydration failed", { mediaId: item.id, error: outcome.error });
    return item;
  }
  if (outcome.skipped) return item;
  const refreshed = await findMedia(item.id);
  return refreshed.ok ? refreshed.value : item;
}

const RECONCILE_BATCH = 50;

export async function reconcileMediaDetails(): Promise<number> {
  const due = await listMediaNeedingDetails(DETAILS_TTL_MS, RECONCILE_BATCH);
  for (const item of due) await enqueue({ kind: "media-details", mediaId: item.id });
  return due.length;
}

export async function runHydrationMessage(message: HydrationMessage): Promise<HydrationOutcome> {
  if (message.kind === "media-episodes") return hydrateMediaEpisodes(message);

  const found = await findMedia(message.mediaId);
  if (!found.ok) return { ok: true, skipped: true }; // media gone; nothing to refresh
  return hydrateMediaDetails(found.value);
}

// A queue batch holds at most 100 messages.
const SEND_BATCH = 100;

export async function enqueueMediaDetails(mediaIds: readonly string[]): Promise<void> {
  for (const part of chunk([...mediaIds], SEND_BATCH)) {
    try {
      await queues["media-hydration"].sendBatch(
        part.map((mediaId) => ({ body: { kind: "media-details", mediaId } as const })),
      );
    } catch (cause) {
      // The reconcile cron picks up any stub left unhydrated.
      logger.warn("failed to enqueue hydration batch", { count: part.length, cause });
    }
  }
}

async function enqueue(message: HydrationMessage): Promise<void> {
  try {
    await queues["media-hydration"].send(message);
  } catch (cause) {
    logger.warn("failed to enqueue hydration", { message, cause });
  }
}

// Best-effort failure recording. Error-path DB issues must not escape.
async function recordFailure(statements: Statement[]): Promise<void> {
  try {
    await runBatch(statements);
  } catch (cause) {
    logger.warn("failed to record hydration error", { cause });
  }
}
