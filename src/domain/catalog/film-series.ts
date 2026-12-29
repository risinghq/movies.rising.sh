import { and, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { db } from "void/db";
import { filmSeries, media } from "@schema";
import type { Statement } from "@/db/kernel";
import { chunk } from "@/shared/chunk";
import type { FilmSeriesInput } from "@/shared/types/metadata";
import { toMediaId } from "./media";

// Below D1's limit of 100 bound values in one statement.
const LINK_BATCH = 50;

export async function findFilmSeries(tmdbId: number): Promise<FilmSeriesInput | null> {
  const rows = await db.select().from(filmSeries).where(eq(filmSeries.tmdbId, tmdbId)).limit(1);
  return rows[0] ?? null;
}

// One film's refresh links every stored film of the series, also those that are
// never refreshed themselves. Rows that already match are not written.
export function filmSeriesWrite(series: FilmSeriesInput): Statement[] {
  const { tmdbId, name, films } = series;
  const mediaIds = films.map((film) => toMediaId("movie", film.tmdbId));

  return [
    db
      .insert(filmSeries)
      .values(series)
      .onConflictDoUpdate({
        target: filmSeries.tmdbId,
        set: { name, films },
        setWhere: sql`film_series.name is not excluded.name
          or film_series.films is not excluded.films`,
      }),
    ...chunk(mediaIds, LINK_BATCH).map((batch) =>
      db
        .update(media)
        .set({ seriesTmdbId: tmdbId })
        .where(and(inArray(media.id, batch), sql`${media.seriesTmdbId} is not ${tmdbId}`)),
    ),
  ];
}

export function leaveFilmSeriesWrite(mediaId: string): Statement[] {
  return [
    db
      .update(media)
      .set({ seriesTmdbId: null })
      .where(and(eq(media.id, mediaId), isNotNull(media.seriesTmdbId))),
  ];
}
