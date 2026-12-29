import { db } from "void/db";
import { and, eq } from "drizzle-orm";
import { libraryEntries, watchEvents } from "@schema";
import { attempt, err, ok, type Result } from "@/result";
import { runBatch, type Statement } from "@/db/kernel";
import type { TrackingError } from "@/domain/errors";
import { findMedia, type MediaRecord } from "@/domain/catalog/media";
import { getUserTimeZone } from "@/domain/user";
import { instantFor, type WatchInstant } from "@/domain/instant";
import { buildWatchEvent, hasWatch, watchEventInsertWrite } from "./watch-events";
import {
  buildEntry,
  entryForPlay,
  findEntry,
  upsertEntry,
  type EntryPatch,
  type LibraryEntryRecord,
} from "./library-entries";
import {
  deriveShowProgress,
  loadShowEpisodes,
  pickEpisodeToLog,
  resolveWatchedEpisodes,
} from "./progress";
import { episodeKey, type EpisodeRef } from "@/shared/tracking";

export type WatchOutcome = { entry: LibraryEntryRecord; watchedEpisodeCount: number };

/** The id of the play lets the user take that one back. */
type LoggedWatch = WatchOutcome & { watchId: string };

async function resolveInstant(userId: string, watchedAt?: number): Promise<WatchInstant> {
  const timeZone = await getUserTimeZone(userId);
  return instantFor(watchedAt ?? Date.now(), timeZone);
}

// A null count means the save did not touch plays.
type SaveOutcome = { entry: LibraryEntryRecord; watchedEpisodeCount: number | null };

// Validate media first so an unknown id is a clean 404 rather than an FK failure.
export async function saveEntry(
  userId: string,
  mediaId: string,
  patch: EntryPatch,
): Promise<Result<SaveOutcome, TrackingError>> {
  const media = await findMedia(mediaId);
  if (!media.ok) return media;

  const prev = await findEntry(userId, mediaId);
  if (!prev.ok) return prev;
  const saved = await upsertEntry(buildEntry(userId, mediaId, prev.value, patch));
  if (!saved.ok) return saved;
  if (patch.filedStatus !== "completed")
    return ok({ entry: saved.value, watchedEpisodeCount: null });

  const completed = await completeWatches(userId, media.value);
  if (!completed.ok) return completed;
  return ok({ entry: saved.value, watchedEpisodeCount: completed.value });
}

// Filing a title as completed claims the user saw all of it, so the plays
// follow: a movie with no play gets one, and a show gets one per aired episode
// it lacks. The plays are undated, so the diary and stats invent no watch day.
// Returns the watched episode count after the backfill.
async function completeWatches(
  userId: string,
  media: MediaRecord,
): Promise<Result<number, TrackingError>> {
  if (media.mediaType === "movie") {
    if (await hasWatch(userId, media.id)) return ok(1);
    const written = await write([
      watchEventInsertWrite(buildWatchEvent(userId, media, null, null)),
    ]);
    return written.ok ? ok(1) : written;
  }

  const { watched, aired, provisionalCount } = await loadShowEpisodes(userId, media.id);
  const seen = new Set(
    resolveWatchedEpisodes(watched, aired, provisionalCount).map((e) =>
      episodeKey(e.seasonNumber, e.episodeNumber),
    ),
  );
  const missing = aired.filter((e) => !seen.has(episodeKey(e.seasonNumber, e.episodeNumber)));
  const after = deriveShowProgress([...watched, ...missing], aired, provisionalCount);
  if (missing.length === 0) return ok(after.watchedEpisodeCount);

  const written = await write(
    missing.map((episode) => watchEventInsertWrite(buildWatchEvent(userId, media, null, episode))),
  );
  return written.ok ? ok(after.watchedEpisodeCount) : written;
}

export async function removeEntry(
  userId: string,
  mediaId: string,
): Promise<Result<void, TrackingError>> {
  const result = await attempt(
    runBatch([
      db
        .delete(libraryEntries)
        .where(and(eq(libraryEntries.userId, userId), eq(libraryEntries.mediaId, mediaId))),
      db
        .delete(watchEvents)
        .where(and(eq(watchEvents.userId, userId), eq(watchEvents.mediaId, mediaId))),
    ]),
    (cause): TrackingError => ({ kind: "persistence_failed", cause }),
  );
  if (!result.ok) return result;
  return ok(undefined);
}

const notAShow = (media: MediaRecord): TrackingError => ({
  kind: "wrong_media_type",
  expected: "show",
  actual: media.mediaType,
});

export async function recordWatch(
  userId: string,
  mediaId: string,
  episode?: EpisodeRef,
  watchedAt?: number,
): Promise<Result<LoggedWatch, TrackingError>> {
  const media = await findMedia(mediaId);
  if (!media.ok) return media;
  if (episode && media.value.mediaType !== "show") return err(notAShow(media.value));

  const prev = await findEntry(userId, mediaId);
  if (!prev.ok) return prev;
  const { entry, write: entryWrite } = entryForPlay(userId, mediaId, prev.value);
  const instant = await resolveInstant(userId, watchedAt);

  if (media.value.mediaType === "movie") {
    const event = buildWatchEvent(userId, media.value, instant, null);
    const written = await write([entryWrite, watchEventInsertWrite(event)]);
    if (!written.ok) return written;
    return ok({ entry, watchedEpisodeCount: 1, watchId: event.id });
  }

  // Load refs once: derive pre-write progress to pick the next episode, then
  // post-write progress in memory for the response. Rewatches collapse in the
  // watched set, so the count comes from the derived progress, not watched + 1.
  const { watched, aired, provisionalCount } = await loadShowEpisodes(userId, mediaId);
  const before = deriveShowProgress(watched, aired, provisionalCount);

  const picked = pickEpisodeToLog(before, media.value.episodeCount, episode);
  if (!picked.ok) return picked;

  const after = picked.value
    ? deriveShowProgress([...watched, picked.value], aired, provisionalCount)
    : deriveShowProgress(watched, aired, provisionalCount + 1);

  const event = buildWatchEvent(userId, media.value, instant, picked.value);
  const written = await write([entryWrite, watchEventInsertWrite(event)]);
  if (!written.ok) return written;
  return ok({ entry, watchedEpisodeCount: after.watchedEpisodeCount, watchId: event.id });
}

export async function unwatchEpisode(
  userId: string,
  mediaId: string,
  episode: EpisodeRef,
): Promise<Result<WatchOutcome, TrackingError>> {
  const media = await findMedia(mediaId);
  if (!media.ok) return media;
  if (media.value.mediaType !== "show") return err(notAShow(media.value));

  const prev = await findEntry(userId, mediaId);
  if (!prev.ok) return prev;
  const entry = prev.value ?? buildEntry(userId, mediaId, null, {});

  const removed = await write([
    db
      .delete(watchEvents)
      .where(
        and(
          eq(watchEvents.userId, userId),
          eq(watchEvents.mediaId, mediaId),
          eq(watchEvents.seasonNumber, episode.seasonNumber),
          eq(watchEvents.episodeNumber, episode.episodeNumber),
        ),
      ),
  ]);
  if (!removed.ok) return removed;

  const { watched, aired, provisionalCount } = await loadShowEpisodes(userId, mediaId);
  const after = deriveShowProgress(watched, aired, provisionalCount);
  return ok({ entry, watchedEpisodeCount: after.watchedEpisodeCount });
}

/** Takes back one play. A play that is already gone leaves everything as it is. */
export async function undoWatch(
  userId: string,
  mediaId: string,
  watchId: string,
): Promise<Result<WatchOutcome, TrackingError>> {
  const media = await findMedia(mediaId);
  if (!media.ok) return media;
  const prev = await findEntry(userId, mediaId);
  if (!prev.ok) return prev;

  const removed = await write([
    db
      .delete(watchEvents)
      .where(
        and(
          eq(watchEvents.id, watchId),
          eq(watchEvents.userId, userId),
          eq(watchEvents.mediaId, mediaId),
        ),
      ),
  ]);
  if (!removed.ok) return removed;

  const entry = prev.value ?? buildEntry(userId, mediaId, null, {});
  if (media.value.mediaType === "movie") {
    const stillWatched = await hasWatch(userId, mediaId);
    return ok({ entry, watchedEpisodeCount: Number(stillWatched) });
  }
  const { watched, aired, provisionalCount } = await loadShowEpisodes(userId, mediaId);
  const after = deriveShowProgress(watched, aired, provisionalCount);
  return ok({ entry, watchedEpisodeCount: after.watchedEpisodeCount });
}

async function write(statements: Statement[]): Promise<Result<void, TrackingError>> {
  const result = await attempt(runBatch(statements), (cause): TrackingError => ({
    kind: "persistence_failed",
    cause,
  }));
  if (!result.ok) return result;
  return ok(undefined);
}
