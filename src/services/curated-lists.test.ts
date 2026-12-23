import { beforeEach, describe, expect, it } from "vite-plus/test";
import { resetDb } from "@/test/d1";
import { addEntry, addMedia, addUser, addWatch } from "@/test/fixtures";
import { buildEntry, upsertEntry } from "@/domain/tracking/library-entries";
import { findCuratedList, type CuratedList } from "@/shared/curated-lists";
import { listSummaries, listTitles } from "./curated-lists";

const slug = "son-suk-ku-four-favorites";
const list = findCuratedList(slug) as CuratedList;
const [scarface, godfather, greenFish] = [111, 238, 95482];

beforeEach(async () => {
  await resetDb();
  await addUser({ id: "ana" });
  await addUser({ id: "ben" });
});

async function statusByTmdbId(userId: string | null) {
  const titles = await listTitles(list, userId);
  return Object.fromEntries(titles.map((title) => [title.tmdbId, title.status]));
}

describe("curated lists", () => {
  it("lists every title when the catalogue holds none of them", async () => {
    const titles = await listTitles(list, null);

    expect(titles.map((title) => title.slug)).toEqual([
      "scarface-111",
      "the-godfather-238",
      "green-fish-95482",
      "jurassic-park-329",
    ]);
    expect(titles.every((title) => title.cachedMediaId === null)).toBe(true);
  });

  it("links a stored title by its own slug", async () => {
    const id = await addMedia({ tmdbId: scarface });

    const [first] = await listTitles(list, null);

    expect(first).toMatchObject({ slug: "movie-111", cachedMediaId: id });
  });

  it("counts a played or completed film as seen, and a planned one as not", async () => {
    const played = await addMedia({ tmdbId: scarface });
    const completed = await addMedia({ tmdbId: godfather });
    const planned = await addMedia({ tmdbId: greenFish });
    await upsertEntry(buildEntry("ana", played, null, {}));
    await addWatch({ userId: "ana", mediaId: played, watchedOn: "2026-01-01" });
    await addEntry({ userId: "ana", mediaId: completed });
    await upsertEntry(buildEntry("ana", planned, null, {}));

    expect(await statusByTmdbId("ana")).toEqual({
      111: "completed",
      238: "completed",
      95482: "planned",
      329: null,
    });
    const seen = async (userId: string | null) =>
      (await listSummaries(userId)).find((summary) => summary.slug === slug)?.seenCount;
    expect(await seen("ana")).toBe(2);
    expect(await seen("ben")).toBe(0);
    expect(await seen(null)).toBe(0);
  });
});
