import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { resetDb } from "@/test/d1";
import { requestUrl } from "@/test/fetch";
import { findMediaByTmdbIds } from "@/domain/catalog/media";
import { addEntry, addMedia, addUser } from "@/test/fixtures";
import { cacheMediaBySlug, searchCatalog } from "./media-catalog";

vi.mock("void/env", () => ({ env: { TMDB_READ_ACCESS_TOKEN: "token" } }));

const fetchMock = vi.fn<typeof fetch>();

const tmdb: Record<string, unknown> = {
  "/3/movie/5": { id: 5, title: "Some Film" },
  "/3/tv/5": { id: 5, name: "Digimon", number_of_seasons: 2, number_of_episodes: 40 },
};

beforeEach(async () => {
  await resetDb();
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (url) => {
    const body = tmdb[requestUrl(url).pathname];
    return body ? Response.json(body) : new Response("missing", { status: 404 });
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("cacheMediaBySlug", () => {
  it("caches the media type whose slug matches", async () => {
    expect(await cacheMediaBySlug("digimon-5")).toBe("tmdb:show:5");

    const [row] = await findMediaByTmdbIds([{ mediaType: "show", tmdbId: 5 }]);
    expect(row).toMatchObject({ slug: "digimon-5", title: "Digimon", episodeCount: 40 });
  });

  it("caches nothing when no title has the slug", async () => {
    expect(await cacheMediaBySlug("another-name-5")).toBeNull();
    expect(await cacheMediaBySlug("no-id-here")).toBeNull();

    const rows = await findMediaByTmdbIds([
      { mediaType: "movie", tmdbId: 5 },
      { mediaType: "show", tmdbId: 5 },
    ]);
    expect(rows).toEqual([]);
  });

  it("caches nothing when TMDB knows neither id", async () => {
    expect(await cacheMediaBySlug("gone-9")).toBeNull();
  });
});

describe("searchCatalog", () => {
  it("marks only titles in the viewer's library, not every cached title", async () => {
    tmdb["/3/search/multi"] = {
      results: [
        { id: 7, title: "Dune", media_type: "movie" },
        { id: 8, title: "Dune Two", media_type: "movie" },
        { id: 9, name: "Dune Show", media_type: "tv" },
        {
          id: 10,
          name: "Denis Villeneuve",
          media_type: "person",
          known_for_department: "Directing",
          known_for: [{ title: "Dune" }, { name: "Dune Show" }, { title: "Arrival" }],
        },
      ],
    };
    await addUser({ id: "u1" });
    const tracked = await addMedia({ tmdbId: 7, title: "Dune", popularity: 2 });
    await addEntry({ userId: "u1", mediaId: tracked });
    await addMedia({ tmdbId: 8, title: "Dune Two", popularity: 1 });

    const signedIn = await searchCatalog({ query: "dune", userId: "u1" });
    expect(signedIn.local.map((r) => [r.title, r.libraryStatus])).toEqual([
      ["Dune", "completed"],
      ["Dune Two", null],
    ]);
    expect(
      signedIn.remote.map((r) => [r.title, r.cachedMediaId !== null, r.libraryStatus]),
    ).toEqual([
      ["Dune", true, "completed"],
      ["Dune Two", true, null],
      ["Dune Show", false, null],
    ]);
    expect(signedIn.people).toEqual([
      {
        tmdbId: 10,
        name: "Denis Villeneuve",
        profilePath: null,
        knownForDepartment: "Directing",
        knownFor: ["Dune", "Dune Show"],
        slug: "denis-villeneuve-10",
      },
    ]);

    const anonymous = await searchCatalog({ query: "dune", userId: null });
    expect([...anonymous.local, ...anonymous.remote].some((r) => r.libraryStatus)).toBe(false);
  });

  it("finds a title longer than D1 allows in a LIKE pattern", async () => {
    tmdb["/3/search/multi"] = { results: [] };
    const title = "Indiana Jones and the Kingdom of the Crystal Skull";
    await addMedia({ tmdbId: 217, title });

    const found = await searchCatalog({ query: title.toLowerCase(), userId: null });
    expect(found.local.map((r) => r.title)).toEqual([title]);
  });
});
