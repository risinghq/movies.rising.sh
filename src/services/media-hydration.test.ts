import { eq } from "drizzle-orm";
import { db } from "void/db";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { castCredits, filmSeries, media, people } from "@schema";
import { resetDb } from "@/test/d1";
import { addMedia } from "@/test/fixtures";
import type { MediaDetail } from "@/shared/types/metadata";
import { loadMedia, reconcileMediaDetails, runHydrationMessage } from "./media-hydration";

const tmdb = vi.hoisted(() => ({
  fetchMovieDetail: vi.fn<(tmdbId: number) => Promise<unknown>>(),
  fetchShowDetail: vi.fn<(tmdbId: number) => Promise<unknown>>(),
  fetchFilmSeries: vi.fn<(tmdbId: number) => Promise<unknown>>(),
  TmdbNotFoundError: class extends Error {},
}));
vi.mock("@/integrations/tmdb", () => ({ ...tmdb, tmdbToken: () => "token" }));
const catalog = vi.hoisted(() => ({
  cacheMediaBySlug: vi.fn<(slug: string) => Promise<string | null>>(),
}));
vi.mock("@/services/media-catalog", () => catalog);
const queue = vi.hoisted(() => ({ send: vi.fn<(message: unknown) => Promise<void>>() }));
vi.mock("void/queues", () => ({ queues: { "media-hydration": queue } }));

const scalars: MediaDetail["scalars"] = {
  title: "Film",
  originalTitle: null,
  overview: null,
  tagline: null,
  posterPath: null,
  backdropPath: null,
  releaseDate: null,
  lastAirDate: null,
  runtime: null,
  seasonCount: null,
  episodeCount: null,
  status: null,
  inProduction: null,
  originalLanguage: null,
  certification: null,
  imdbId: null,
  voteAverage: null,
  voteCount: null,
  popularity: 1,
};

function person(tmdbId: number, popularity: number) {
  return {
    tmdbId,
    name: `Person ${tmdbId}`,
    profilePath: null,
    gender: null,
    knownForDepartment: "Acting",
    popularity,
  };
}

function cast(creditId: string, personTmdbId: number, character: string) {
  return { creditId, personTmdbId, character, billingOrder: 0, episodeCount: null };
}

function detail(overrides: Partial<MediaDetail>): MediaDetail {
  return {
    scalars,
    genres: [],
    companies: [],
    people: [],
    cast: [],
    crew: [],
    titles: [],
    seasonNumbers: [],
    seriesTmdbId: null,
    ...overrides,
  };
}

// Stamps every credit with a sentinel so a rewrite shows as a changed value.
async function markCreditsUntouched() {
  await db.update(castCredits).set({ updatedAt: 1 });
}

async function refresh(mediaId: string, fetched: MediaDetail) {
  tmdb.fetchMovieDetail.mockResolvedValue(fetched);
  await db.update(media).set({ detailsHydratedAt: 1 }).where(eq(media.id, mediaId));
  const outcome = await runHydrationMessage({ kind: "media-details", mediaId });
  expect(outcome).toEqual({ ok: true, skipped: false });
}

async function storedCredits() {
  const rows = await db.select().from(castCredits);
  return rows.map((r) => ({ id: r.id, character: r.character, updatedAt: r.updatedAt }));
}

describe("media details refresh", () => {
  let mediaId: string;

  beforeEach(async () => {
    await resetDb();
    tmdb.fetchMovieDetail.mockReset();
    mediaId = await addMedia({ tmdbId: 1 });
  });

  it("rewrites no relation when TMDB returns the same content", async () => {
    const same = detail({
      people: [person(10, 5), person(11, 5)],
      cast: [cast("a", 10, "Hero"), cast("b", 11, "Villain")],
    });
    await refresh(mediaId, same);
    await markCreditsUntouched();

    await refresh(mediaId, {
      ...same,
      people: [person(10, 9), person(11, 9)],
    });

    expect(await storedCredits()).toEqual([
      { id: "a", character: "Hero", updatedAt: 1 },
      { id: "b", character: "Villain", updatedAt: 1 },
    ]);
    const [stored] = await db.select().from(people).where(eq(people.tmdbId, 10));
    expect(stored?.popularity).toBe(5);
  });

  it("writes only the credits that changed or vanished", async () => {
    await refresh(
      mediaId,
      detail({
        people: [person(10, 5), person(11, 5), person(12, 5)],
        cast: [cast("a", 10, "Hero"), cast("b", 11, "Villain"), cast("c", 12, "Extra")],
      }),
    );
    await markCreditsUntouched();

    await refresh(
      mediaId,
      detail({
        people: [person(10, 5), person(11, 5), person(13, 5)],
        cast: [cast("a", 10, "Hero"), cast("b", 11, "Anti-hero"), cast("d", 13, "Newcomer")],
      }),
    );

    const credits = (await storedCredits()).sort((x, y) => x.id.localeCompare(y.id));
    expect(credits.map((c) => [c.id, c.character])).toEqual([
      ["a", "Hero"],
      ["b", "Anti-hero"],
      ["d", "Newcomer"],
    ]);
    expect(credits.find((c) => c.id === "a")?.updatedAt).toBe(1);
    expect(credits.find((c) => c.id === "b")?.updatedAt).not.toBe(1);
  });
});

describe("film series", () => {
  beforeEach(resetDb);

  const film = (tmdbId: number) => ({
    tmdbId,
    title: `Film ${tmdbId}`,
    posterPath: null,
    releaseDate: null,
  });
  const series = { tmdbId: 9, name: "Saga", films: [film(1), film(2), film(3)] };

  async function seriesOfFilms() {
    const rows = await db.select().from(media).orderBy(media.tmdbId);
    return rows.map((row) => row.seriesTmdbId);
  }

  it("links every stored film, keeps them when TMDB fails, and lets one leave", async () => {
    const first = await addMedia({ tmdbId: 1 });
    await addMedia({ tmdbId: 2, tier: "known" });
    await addMedia({ tmdbId: 4 });

    tmdb.fetchFilmSeries.mockResolvedValue(series);
    await refresh(first, detail({ seriesTmdbId: 9 }));
    expect(await db.select().from(filmSeries)).toEqual([series]);
    expect(await seriesOfFilms()).toEqual([9, 9, null]);

    tmdb.fetchFilmSeries.mockRejectedValue(new Error("down"));
    await refresh(first, detail({ seriesTmdbId: 9 }));
    expect(await seriesOfFilms()).toEqual([9, 9, null]);

    await refresh(first, detail({ seriesTmdbId: null }));
    expect(await seriesOfFilms()).toEqual([null, 9, null]);
  });
});

describe("reconcile", () => {
  beforeEach(resetDb);

  it("enqueues only indexed titles that are due", async () => {
    const indexed = await addMedia({ tmdbId: 1 });
    await addMedia({ tmdbId: 2, tier: "known" });
    queue.send.mockClear();

    expect(await reconcileMediaDetails()).toBe(1);
    expect(queue.send).toHaveBeenCalledWith({ kind: "media-details", mediaId: indexed });
  });

  it("leaves a title that TMDB deleted alone, and retries one that failed", async () => {
    const mediaId = await addMedia({ tmdbId: 1 });

    tmdb.fetchMovieDetail.mockRejectedValue(new Error("down"));
    expect((await runHydrationMessage({ kind: "media-details", mediaId })).ok).toBe(false);
    expect(await reconcileMediaDetails()).toBe(1);

    tmdb.fetchMovieDetail.mockRejectedValue(new tmdb.TmdbNotFoundError("gone"));
    expect((await runHydrationMessage({ kind: "media-details", mediaId })).ok).toBe(true);
    expect(await reconcileMediaDetails()).toBe(0);
  });
});

describe("loading a title page", () => {
  beforeEach(async () => {
    await resetDb();
    tmdb.fetchMovieDetail.mockReset();
    catalog.cacheMediaBySlug.mockReset();
  });

  it("gives an anonymous viewer a miss without a TMDB lookup", async () => {
    expect(await loadMedia("movie-99", { canIngest: false })).toBeNull();
    expect(catalog.cacheMediaBySlug).not.toHaveBeenCalled();
  });

  it("leaves a stub unhydrated for an anonymous viewer", async () => {
    await addMedia({ tmdbId: 1 });

    const item = await loadMedia("movie-1", { canIngest: false });

    expect(item?.tmdbId).toBe(1);
    expect(tmdb.fetchMovieDetail).not.toHaveBeenCalled();
    const [stored] = await db.select().from(media);
    expect(stored?.detailsHydratedAt).toBeNull();
  });

  it("looks up an unknown title for a signed-in viewer", async () => {
    catalog.cacheMediaBySlug.mockResolvedValue(null);

    await loadMedia("movie-99", { canIngest: true });

    expect(catalog.cacheMediaBySlug).toHaveBeenCalledWith("movie-99");
  });

  it("promotes a known title only for a signed-in viewer", async () => {
    const id = await addMedia({ tmdbId: 1, tier: "known" });
    tmdb.fetchMovieDetail.mockResolvedValue(detail({}));
    const tierOf = async () => (await db.select().from(media).where(eq(media.id, id)))[0]?.tier;

    await loadMedia("movie-1", { canIngest: false });
    expect(await tierOf()).toBe("known");

    await loadMedia("movie-1", { canIngest: true });
    expect(await tierOf()).toBe("indexed");
  });

  it("hydrates a stub for a signed-in viewer", async () => {
    const id = await addMedia({ tmdbId: 1 });
    tmdb.fetchMovieDetail.mockResolvedValue(detail({}));

    await loadMedia("movie-1", { canIngest: true });

    const [stored] = await db.select().from(media).where(eq(media.id, id));
    expect(stored?.detailsHydratedAt).not.toBeNull();
  });
});
