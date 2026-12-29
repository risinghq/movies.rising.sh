import { nextAirings, type Airing } from "@/domain/catalog/episodes";
import type { LibraryEntryWithProgress, LibraryMedia } from "@/domain/tracking/library-entries";
import { todayUtc } from "@/shared/dates";

const LIMIT = 6;

export type ComingUp = {
  media: LibraryMedia;
  day: string;
  /** Null for a film. */
  episode: Airing | null;
};

/**
 * What the viewer waits for, soonest first: the next episode of each show in the library and
 * the films that are not out yet. A title they paused or dropped is not waited for.
 */
export async function loadComingUp(
  entries: readonly LibraryEntryWithProgress[],
): Promise<ComingUp[]> {
  const awaited = entries
    .filter((entry) => entry.status !== "paused" && entry.status !== "dropped")
    .map((entry) => entry.media);
  const airings = await nextAirings(
    awaited.filter((media) => media.mediaType === "show").map((media) => media.id),
  );

  const today = todayUtc();
  return awaited
    .flatMap((media): ComingUp[] => {
      const episode = airings.get(media.id) ?? null;
      if (episode) return [{ media, day: episode.airDate, episode }];

      const isUnreleasedFilm = media.mediaType === "movie" && (media.releaseDate ?? "") > today;
      return isUnreleasedFilm ? [{ media, day: media.releaseDate!, episode: null }] : [];
    })
    .sort((a, b) => a.day.localeCompare(b.day))
    .slice(0, LIMIT);
}
