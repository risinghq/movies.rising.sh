import { db } from "void/db";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { libraryEntries, media, watchEvents } from "@schema";
import { attempt, ok, type Result } from "@/result";
import { selectByIds, type Statement } from "@/db/kernel";
import type { MediaRecord } from "@/domain/catalog/media";
import type { TrackingError } from "@/domain/errors";
import { listShowProgress } from "./progress";
import { resolveStatus, type LibraryStatus } from "@/shared/library-status";

export type LibraryEntryRecord = typeof libraryEntries.$inferSelect;

// The library lists hundreds of entries, so each carries only the media fields
// a card shows, not the full catalog row.
const libraryMediaColumns = {
  id: media.id,
  title: media.title,
  slug: media.slug,
  mediaType: media.mediaType,
  posterPath: media.posterPath,
  releaseDate: media.releaseDate,
  voteAverage: media.voteAverage,
  episodeCount: media.episodeCount,
};

export type LibraryMedia = Pick<MediaRecord, keyof typeof libraryMediaColumns>;

export type LibraryEntryWithProgress = LibraryEntryRecord & {
  media: LibraryMedia;
  status: LibraryStatus;
  watchedEpisodeCount: number;
  airedEpisodeCount: number | null;
  lastWatchedAt: number | null;
};

// An omitted field keeps the previous value.
export type EntryPatch = {
  filedStatus?: LibraryStatus;
  score100?: number | null;
  notes?: string | null;
};

export function buildEntry(
  userId: string,
  mediaId: string,
  prev: LibraryEntryRecord | null,
  patch: EntryPatch,
): LibraryEntryRecord {
  const now = Date.now();
  const filedStatus = patch.filedStatus ?? prev?.filedStatus ?? "planned";
  return {
    id: prev?.id ?? crypto.randomUUID(),
    userId,
    mediaId,
    filedStatus,
    completedAt: completedAtFor(filedStatus, prev, now),
    score100: patch.score100 !== undefined ? patch.score100 : (prev?.score100 ?? null),
    notes: patch.notes !== undefined ? patch.notes : (prev?.notes ?? null),
    importId: prev?.importId ?? null,
    createdAt: prev?.createdAt ?? now,
    updatedAt: now,
  };
}

// Set on the move into completed, kept while it stays there, cleared when the
// title leaves it so a later finish dates itself again.
function completedAtFor(
  status: LibraryStatus,
  prev: LibraryEntryRecord | null,
  now: number,
): number | null {
  if (status !== "completed") return null;
  return prev?.filedStatus === "completed" ? (prev.completedAt ?? null) : now;
}

function entryUpsertWrite(row: LibraryEntryRecord): Statement {
  return db
    .insert(libraryEntries)
    .values(row)
    .onConflictDoUpdate({
      target: [libraryEntries.userId, libraryEntries.mediaId],
      set: {
        filedStatus: row.filedStatus,
        score100: row.score100,
        notes: row.notes,
        completedAt: row.completedAt,
        updatedAt: row.updatedAt,
      },
    });
}

// The entry a new play writes. A play on a paused or dropped title means the
// user picked it back up, so it refiles the title as watching. Any other filed
// status or score stays as the user set it.
export function entryForPlay(
  userId: string,
  mediaId: string,
  prev: LibraryEntryRecord | null,
): { entry: LibraryEntryRecord; write: Statement } {
  if (prev?.filedStatus === "paused" || prev?.filedStatus === "dropped") {
    const entry = buildEntry(userId, mediaId, prev, { filedStatus: "watching" });
    return { entry, write: entryUpsertWrite(entry) };
  }
  const entry = prev ?? buildEntry(userId, mediaId, null, {});
  return { entry, write: ensureEntryWrite(entry) };
}

// Registers a title without overwriting an existing filed status or score.
function ensureEntryWrite(row: LibraryEntryRecord): Statement {
  return db
    .insert(libraryEntries)
    .values(row)
    .onConflictDoNothing({
      target: [libraryEntries.userId, libraryEntries.mediaId],
    });
}

export async function findEntry(
  userId: string,
  mediaId: string,
): Promise<Result<LibraryEntryRecord | null, TrackingError>> {
  const rows = await attempt(
    db
      .select()
      .from(libraryEntries)
      .where(and(eq(libraryEntries.userId, userId), eq(libraryEntries.mediaId, mediaId)))
      .limit(1),
    (cause): TrackingError => ({ kind: "persistence_failed", cause }),
  );
  if (!rows.ok) return rows;
  return ok(rows.value[0] ?? null);
}

export async function upsertEntry(
  row: LibraryEntryRecord,
): Promise<Result<LibraryEntryRecord, TrackingError>> {
  const result = await attempt(db.batch([entryUpsertWrite(row)]), (cause): TrackingError => ({
    kind: "persistence_failed",
    cause,
  }));
  if (!result.ok) return result;
  return ok(row);
}

// lastWatchedAt is null when every play of the title is undated.
type WatchSummary = { lastWatchedAt: number | null };

async function watchSummaries(
  userId: string,
  mediaIds: readonly string[],
): Promise<Map<string, WatchSummary>> {
  const rows = await selectByIds(mediaIds, (batch) =>
    db
      .select({
        mediaId: watchEvents.mediaId,
        lastWatchedAt: sql<number | null>`max(${watchEvents.watchedAt})`,
      })
      .from(watchEvents)
      .where(and(eq(watchEvents.userId, userId), inArray(watchEvents.mediaId, batch)))
      .groupBy(watchEvents.mediaId),
  );
  return new Map(rows.map((row) => [row.mediaId, { lastWatchedAt: row.lastWatchedAt }]));
}

export async function libraryMediaIds(
  userId: string,
  mediaIds: readonly string[],
): Promise<Set<string>> {
  const rows = await selectByIds(mediaIds, (batch) =>
    db
      .select({ mediaId: libraryEntries.mediaId })
      .from(libraryEntries)
      .where(and(eq(libraryEntries.userId, userId), inArray(libraryEntries.mediaId, batch))),
  );
  return new Set(rows.map((r) => r.mediaId));
}

// The displayed status of each movie in the library; other ids are absent.
export async function movieStatuses(
  userId: string,
  movieIds: readonly string[],
): Promise<Map<string, LibraryStatus>> {
  const [entries, summaries] = await Promise.all([
    selectByIds(movieIds, (batch) =>
      db
        .select({ mediaId: libraryEntries.mediaId, filedStatus: libraryEntries.filedStatus })
        .from(libraryEntries)
        .where(and(eq(libraryEntries.userId, userId), inArray(libraryEntries.mediaId, batch))),
    ),
    watchSummaries(userId, movieIds),
  ]);
  return new Map(
    entries.map(({ mediaId, filedStatus }) => {
      const complete = summaries.has(mediaId);
      return [mediaId, resolveStatus(filedStatus, { complete, watchedCount: complete ? 1 : 0 })];
    }),
  );
}

export async function entriesWithProgress(userId: string): Promise<LibraryEntryWithProgress[]> {
  const rows = await db
    .select({ entry: libraryEntries, media: libraryMediaColumns })
    .from(libraryEntries)
    .innerJoin(media, eq(libraryEntries.mediaId, media.id))
    .where(eq(libraryEntries.userId, userId))
    .orderBy(desc(libraryEntries.updatedAt));

  const showIds = rows.filter((r) => r.media.mediaType === "show").map((r) => r.media.id);
  const [progress, summaries] = await Promise.all([
    listShowProgress(userId, showIds),
    watchSummaries(
      userId,
      rows.map((r) => r.media.id),
    ),
  ]);

  return rows.map(({ entry, media }) => {
    const summary = summaries.get(media.id) ?? null;
    const show = progress.get(media.id);

    const watchedEpisodeCount =
      media.mediaType === "movie" ? (summary ? 1 : 0) : (show?.watchedEpisodeCount ?? 0);
    const complete =
      media.mediaType === "movie" ? summary !== null : (show?.allAiredWatched ?? false);

    return {
      ...entry,
      media,
      status: resolveStatus(entry.filedStatus, { complete, watchedCount: watchedEpisodeCount }),
      watchedEpisodeCount,
      airedEpisodeCount: show?.airedEpisodeCount ?? null,
      lastWatchedAt: summary?.lastWatchedAt ?? null,
    };
  });
}
