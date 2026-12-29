import * as v from "valibot";
import { tmdbFetch } from "./client";
import { Id, NonEmptyStr, NullStr, looseArray, parse } from "./parse";
import type { FilmSeriesInput } from "@/shared/types/metadata";

// TMDB calls a film series a collection and its films parts.
const Collection = v.object({
  id: Id,
  name: NonEmptyStr,
  parts: looseArray(
    v.object({ id: Id, title: NonEmptyStr, poster_path: NullStr, release_date: NullStr }),
  ),
});

export async function fetchFilmSeries(tmdbId: number): Promise<FilmSeriesInput> {
  return parseFilmSeries(await tmdbFetch<unknown>(`/collection/${tmdbId}`));
}

/** Oldest first. A film without a date is still to come, so it goes last. */
export function parseFilmSeries(raw: unknown): FilmSeriesInput {
  const { id, name, parts } = parse(Collection, raw);
  const films = parts
    .map((part) => ({
      tmdbId: part.id,
      title: part.title,
      posterPath: part.poster_path,
      releaseDate: part.release_date,
    }))
    .sort((a, b) => (a.releaseDate ?? "9999").localeCompare(b.releaseDate ?? "9999"));
  return { tmdbId: id, name, films };
}
