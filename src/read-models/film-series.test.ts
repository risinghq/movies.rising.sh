import { db } from "void/db";
import { beforeEach, describe, expect, it } from "vite-plus/test";
import { filmSeries } from "@schema";
import { resetDb } from "@/test/d1";
import { addEntry, addMedia, addUser } from "@/test/fixtures";
import { parseFilmSeries } from "@/integrations/tmdb/series";
import { loadFilmSeries } from "./film-series";

const part = (id: number, releaseDate: string) => ({
  id,
  title: `Part ${id}`,
  poster_path: "",
  release_date: releaseDate,
});

describe("film series", () => {
  beforeEach(resetDb);

  it("lists the films as they came out, with what the viewer has seen", async () => {
    await db.insert(filmSeries).values(
      parseFilmSeries({
        id: 9,
        name: "Saga",
        parts: [part(3, ""), part(2, "2008-07-16"), { id: 5 }, part(1, "2005-06-10")],
      }),
    );
    await addUser({ id: "user-1" });
    const first = await addMedia({ tmdbId: 1 });
    const second = await addMedia({ tmdbId: 2 });
    await addEntry({ userId: "user-1", mediaId: first });
    await addEntry({ userId: "user-1", mediaId: second, filedStatus: "planned" });

    const item = { id: second, seriesTmdbId: 9 };
    const series = await loadFilmSeries(item, "user-1");
    expect(
      series?.films.map(({ slug, year, isSeen, isCurrent }) => [slug, year, isSeen, isCurrent]),
    ).toEqual([
      ["movie-1", "2005", true, false],
      ["movie-2", "2008", false, true],
      ["part-3-3", null, false, false],
    ]);

    const asGuest = await loadFilmSeries(item, null);
    expect(asGuest?.films.some((film) => film.isSeen)).toBe(false);
  });

  it("shows nothing for a series with one film", async () => {
    await db
      .insert(filmSeries)
      .values(parseFilmSeries({ id: 9, name: "Saga", parts: [part(1, "2005-06-10")] }));
    expect(await loadFilmSeries({ id: "tmdb:movie:1", seriesTmdbId: 9 }, null)).toBeNull();
  });
});
