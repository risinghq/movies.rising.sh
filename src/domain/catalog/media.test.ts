import { beforeEach, describe, expect, it } from "vite-plus/test";
import { db } from "void/db";
import { media } from "@schema";
import { runBatch } from "@/db/kernel";
import { resetDb } from "@/test/d1";
import {
  findMediaByTmdbIds,
  listIndexedSlugs,
  mediaStubsWrite,
  searchLocalMedia,
  toMediaId,
  upsertMediaFromTmdb,
} from "./media";

async function addMovies(count: number) {
  for (let tmdbId = 1; tmdbId <= count; tmdbId++) {
    await upsertMediaFromTmdb({
      mediaType: "movie",
      tmdbId,
      title: `Movie ${tmdbId}`,
      slug: `movie-${tmdbId}`,
      popularity: tmdbId,
    });
  }
}

beforeEach(resetDb);

describe("findMediaByTmdbIds", () => {
  it("finds more ids than one statement can bind", async () => {
    const ids = Array.from({ length: 250 }, (_, i) => ({
      mediaType: "movie" as const,
      tmdbId: i + 1,
    }));
    await runBatch(mediaStubsWrite(ids.map((id) => ({ ...id, title: `Movie ${id.tmdbId}` }))));

    const rows = await findMediaByTmdbIds(ids);

    expect(rows).toHaveLength(250);
  });

  it("matches on media type as well as id", async () => {
    await addMovies(2);

    const rows = await findMediaByTmdbIds([
      { mediaType: "movie", tmdbId: 1 },
      { mediaType: "show", tmdbId: 2 },
    ]);

    expect(rows.map((row) => row.slug)).toEqual(["movie-1"]);
  });
});

describe("listIndexedSlugs", () => {
  it("lists indexed titles only, most popular first", async () => {
    await addMovies(2);
    await db.insert(media).values({
      id: toMediaId("movie", 99),
      mediaType: "movie",
      tmdbId: 99,
      slug: "known-99",
      title: "Known",
      popularity: 999,
      tier: "known",
      createdAt: 0,
      updatedAt: 0,
    });

    expect(await listIndexedSlugs(10)).toEqual(["movie-2", "movie-1"]);
  });
});

describe("searchLocalMedia", () => {
  it("matches a title fragment, most popular first", async () => {
    await addMovies(12);

    const rows = await searchLocalMedia("movie 1", 5);

    expect(rows.map((row) => row.tmdbId)).toEqual([12, 11, 10, 1]);
  });
});
