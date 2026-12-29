import { beforeEach, describe, expect, it } from "vite-plus/test";
import { runBatch } from "@/db/kernel";
import { mediaEpisodesWrite } from "@/domain/catalog/episodes";
import { entriesWithProgress } from "@/domain/tracking/library-entries";
import type { LibraryStatus } from "@/shared/library-status";
import { resetDb } from "@/test/d1";
import { addEntry, addMedia, addUser } from "@/test/fixtures";
import { loadComingUp } from "./coming-up";

const userId = "viewer";

async function addShow(tmdbId: number, airDates: (string | null)[], filedStatus?: LibraryStatus) {
  const mediaId = await addMedia({ mediaType: "show", tmdbId, title: `Show ${tmdbId}` });
  await runBatch(
    mediaEpisodesWrite(
      mediaId,
      airDates.map((airDate, index) => ({
        seasonNumber: 1,
        episodeNumber: index + 1,
        name: null,
        runtime: null,
        airDate,
      })),
    ),
  );
  await addEntry({ userId, mediaId, filedStatus });
}

async function addFilm(tmdbId: number, releaseDate: string) {
  const mediaId = await addMedia({ tmdbId, title: `Film ${tmdbId}`, releaseDate });
  await addEntry({ userId, mediaId, filedStatus: "planned" });
}

beforeEach(async () => {
  await resetDb();
  await addUser({ id: userId });
});

describe("loadComingUp", () => {
  it("lists the next episode of each show and the unreleased films, soonest first", async () => {
    await addShow(1, ["2020-01-01", "2999-03-01", "2999-03-08"], "watching");
    await addShow(2, ["2020-01-01", null], "watching");
    await addShow(3, ["2999-01-01"], "dropped");
    await addShow(4, ["2999-01-01"], "paused");
    await addFilm(5, "2999-02-01");
    await addFilm(6, "2020-02-01");

    const items = await loadComingUp(await entriesWithProgress(userId));

    expect(items.map(({ media, day, episode }) => [media.title, day, episode])).toEqual([
      ["Film 5", "2999-02-01", null],
      ["Show 1", "2999-03-01", { seasonNumber: 1, episodeNumber: 2, airDate: "2999-03-01" }],
    ]);
  });
});
