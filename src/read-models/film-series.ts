import { findFilmSeries } from "@/domain/catalog/film-series";
import { listTitles, toMediaId, type MediaRecord } from "@/domain/catalog/media";
import { libraryStatuses } from "@/domain/tracking/library-entries";
import { yearOf } from "@/shared/format-media";
import { slugify } from "@/shared/slug";

/** The series a film belongs to, in release order, with the films the viewer has seen. */
export async function loadFilmSeries(
  item: Pick<MediaRecord, "id" | "seriesTmdbId">,
  userId: string | null,
) {
  if (item.seriesTmdbId === null) return null;
  const series = await findFilmSeries(item.seriesTmdbId);
  // TMDB opens a series when a second film is only planned.
  if (!series || series.films.length < 2) return null;

  const films = series.films.map((film) => ({ ...film, id: toMediaId("movie", film.tmdbId) }));
  const ids = films.map((film) => film.id);
  const [titles, statuses] = await Promise.all([
    listTitles(ids),
    userId ? libraryStatuses(userId, ids) : null,
  ]);
  const slugs = new Map(titles.map((title) => [title.id, title.slug]));

  return {
    name: series.name,
    films: films.map(({ id, tmdbId, title, posterPath, releaseDate }) => ({
      // A film outside the catalogue links by its TMDB slug, and its page stores it.
      slug: slugs.get(id) ?? slugify(title, tmdbId),
      title,
      posterPath,
      year: yearOf(releaseDate),
      isSeen: statuses?.get(id) === "completed",
      isCurrent: id === item.id,
    })),
  };
}

export type FilmSeriesView = NonNullable<Awaited<ReturnType<typeof loadFilmSeries>>>;
