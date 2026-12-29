import { db } from "void/db";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { libraryEntries, media, watchEvents } from "@schema";
import { attempt, ok, type Result } from "@/result";
import { selectByIds, type Statement } from "@/db/kernel";
import type { MediaRecord } from "@/domain/catalog/media";
import { genresByMedia } from "@/domain/catalog/metadata";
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
  runtime: media.runtime,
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

/** The genres of each title in the library, by the id of the title. */
export async function libraryGenres(userId: string): Promise<Record<string, string[]>> {
  const titles = db
    .select({ id: libraryEntries.mediaId })
    .from(libraryEntries)
    .where(eq(libraryEntries.userId, userId));
  return Object.fromEntries(await genresByMedia(titles));
}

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

type Title = Pick<MediaRecord, "id" | "mediaType">;

/** How far the user is with each of these titles, from their plays. */
async function loadPlays(userId: string, titles: readonly Title[]) {
  const showIds = titles.filter((title) => title.mediaType === "show").map((title) => title.id);
  const [progress, summaries] = await Promise.all([
    listShowProgress(userId, showIds),
    watchSummaries(
      userId,
      titles.map((title) => title.id),
    ),
  ]);

  return ({ id, mediaType }: Title) => {
    const summary = summaries.get(id);
    const show = progress.get(id);
    const isMovie = mediaType === "movie";
    return {
      watchedEpisodeCount: isMovie
        ? Number(summary !== undefined)
        : (show?.watchedEpisodeCount ?? 0),
      complete: isMovie ? summary !== undefined : (show?.allAiredWatched ?? false),
      airedEpisodeCount: show?.airedEpisodeCount ?? null,
      lastWatchedAt: summary?.lastWatchedAt ?? null,
    };
  };
}

/** The status the user sees on each title; ids outside the library are absent. */
export async function libraryStatuses(
  userId: string,
  mediaIds: readonly string[],
): Promise<Map<string, LibraryStatus>> {
  const rows = await selectByIds(mediaIds, (batch) =>
    db
      .select({
        id: media.id,
        mediaType: media.mediaType,
        filedStatus: libraryEntries.filedStatus,
      })
      .from(libraryEntries)
      .innerJoin(media, eq(libraryEntries.mediaId, media.id))
      .where(and(eq(libraryEntries.userId, userId), inArray(libraryEntries.mediaId, batch))),
  );
  const playsOf = await loadPlays(userId, rows);

  return new Map(
    rows.map((row) => {
      const { complete, watchedEpisodeCount } = playsOf(row);
      return [
        row.id,
        resolveStatus(row.filedStatus, { complete, watchedCount: watchedEpisodeCount }),
      ];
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

  const playsOf = await loadPlays(
    userId,
    rows.map((row) => row.media),
  );

  return rows.map(({ entry, media }) => {
    const { complete, ...plays } = playsOf(media);
    const progress = { complete, watchedCount: plays.watchedEpisodeCount };
    return { ...entry, media, status: resolveStatus(entry.filedStatus, progress), ...plays };
  });
}
