import { asc, eq, inArray, or } from "drizzle-orm";
import { db } from "void/db";
import { favoriteMedia, favoritePeople, libraryEntries, media, people, watchEvents } from "@schema";
import type { MediaType } from "@/domain/catalog/media";
import { libraryStatuses } from "@/domain/tracking/library-entries";
import type { LibraryStatus } from "@/shared/library-status";

type ExportedPlay = {
  /** Null together with the other two for a play whose date is unknown. */
  watchedAt: string | null;
  /** The member's own calendar day, which can differ from the UTC day. */
  watchedOn: string | null;
  utcOffsetMinutes: number | null;
  season: number | null;
  episode: number | null;
};

type ExportedTitle = {
  type: MediaType;
  title: string;
  releaseDate: string | null;
  tmdbId: number;
  imdbId: string | null;
  /** Null for a favorite that was never filed. */
  status: LibraryStatus | null;
  scoreOutOf100: number | null;
  note: string | null;
  isFavorite: boolean;
  addedAt: string | null;
  plays: ExportedPlay[];
};

/** `version` goes up when a field changes its name or meaning. */
type LibraryExport = {
  version: 1;
  exportedAt: string;
  titles: ExportedTitle[];
  favoritePeople: { name: string; tmdbId: number; imdbId: string | null }[];
};

/** Everything a member recorded, with the ids that let another tracker find each title. */
export async function exportLibrary(userId: string, now = new Date()): Promise<LibraryExport> {
  const [titles, entries, plays, favorites, favoritePeople] = await Promise.all([
    listTitles(userId),
    db.select().from(libraryEntries).where(eq(libraryEntries.userId, userId)),
    listPlays(userId),
    db
      .select({ mediaId: favoriteMedia.mediaId })
      .from(favoriteMedia)
      .where(eq(favoriteMedia.userId, userId)),
    listPeople(userId),
  ]);
  const statuses = await libraryStatuses(
    userId,
    entries.map((entry) => entry.mediaId),
  );

  const entryOf = new Map(entries.map((entry) => [entry.mediaId, entry]));
  const playsOf = Map.groupBy(plays, (play) => play.mediaId);
  const favoriteIds = new Set(favorites.map((favorite) => favorite.mediaId));

  return {
    version: 1,
    exportedAt: now.toISOString(),
    titles: titles.map(({ id, ...title }) => {
      const entry = entryOf.get(id);
      return {
        ...title,
        status: statuses.get(id) ?? null,
        scoreOutOf100: entry?.score100 ?? null,
        note: entry?.notes ?? null,
        isFavorite: favoriteIds.has(id),
        addedAt: isoOf(entry?.createdAt),
        plays: (playsOf.get(id) ?? []).map((play) => ({
          watchedAt: isoOf(play.watchedAt),
          watchedOn: play.watchedOn,
          utcOffsetMinutes: play.utcOffsetMinutes,
          season: play.season,
          episode: play.episode,
        })),
      };
    }),
    favoritePeople,
  };
}

function isoOf(instant: number | null | undefined): string | null {
  return instant == null ? null : new Date(instant).toISOString();
}

function listTitles(userId: string) {
  const filed = db
    .select({ id: libraryEntries.mediaId })
    .from(libraryEntries)
    .where(eq(libraryEntries.userId, userId));
  const watched = db
    .select({ id: watchEvents.mediaId })
    .from(watchEvents)
    .where(eq(watchEvents.userId, userId));
  const favorite = db
    .select({ id: favoriteMedia.mediaId })
    .from(favoriteMedia)
    .where(eq(favoriteMedia.userId, userId));

  return db
    .select({
      id: media.id,
      type: media.mediaType,
      title: media.title,
      releaseDate: media.releaseDate,
      tmdbId: media.tmdbId,
      imdbId: media.imdbId,
    })
    .from(media)
    .where(or(inArray(media.id, filed), inArray(media.id, watched), inArray(media.id, favorite)))
    .orderBy(asc(media.title), asc(media.id));
}

function listPlays(userId: string) {
  return db
    .select({
      mediaId: watchEvents.mediaId,
      watchedAt: watchEvents.watchedAt,
      watchedOn: watchEvents.watchedOn,
      utcOffsetMinutes: watchEvents.utcOffsetMinutes,
      season: watchEvents.seasonNumber,
      episode: watchEvents.episodeNumber,
    })
    .from(watchEvents)
    .where(eq(watchEvents.userId, userId))
    .orderBy(
      asc(watchEvents.watchedAt),
      asc(watchEvents.seasonNumber),
      asc(watchEvents.episodeNumber),
    );
}

function listPeople(userId: string) {
  return db
    .select({ name: people.name, tmdbId: people.tmdbId, imdbId: people.imdbId })
    .from(favoritePeople)
    .innerJoin(people, eq(favoritePeople.personId, people.id))
    .where(eq(favoritePeople.userId, userId))
    .orderBy(asc(people.name));
}
