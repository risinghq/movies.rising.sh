import { beforeEach, describe, expect, it } from "vite-plus/test";
import { db } from "void/db";
import { eq } from "drizzle-orm";
import { watchEvents } from "@schema";
import { resetDb } from "@/test/d1";
import { addMedia, addUser } from "@/test/fixtures";
import { runBatch } from "@/db/kernel";
import { mediaEpisodesWrite } from "@/domain/catalog/episodes";
import { recordWatch, saveEntry } from "./commands";

const episode = (seasonNumber: number, episodeNumber: number) => ({
  seasonNumber,
  episodeNumber,
  name: `S${seasonNumber}E${episodeNumber}`,
  runtime: 24,
  airDate: "2020-01-01",
});

async function plays(mediaId: string) {
  return db
    .select({
      seasonNumber: watchEvents.seasonNumber,
      episodeNumber: watchEvents.episodeNumber,
      watchedOn: watchEvents.watchedOn,
    })
    .from(watchEvents)
    .where(eq(watchEvents.mediaId, mediaId));
}

beforeEach(async () => {
  await resetDb();
  await addUser({ id: "u1" });
});

describe("saveEntry as completed", () => {
  it("fills the episodes a show lacks with undated plays", async () => {
    const showId = await addMedia({ mediaType: "show", tmdbId: 1 });
    await runBatch(mediaEpisodesWrite(showId, [episode(1, 1), episode(1, 2), episode(2, 1)]));
    await recordWatch("u1", showId, { seasonNumber: 1, episodeNumber: 1 });

    const result = await saveEntry("u1", showId, { filedStatus: "completed" });

    expect(result.ok && result.value.watchedEpisodeCount).toBe(3);
    const rows = await plays(showId);
    const undated = rows.filter((r) => r.watchedOn === null);
    expect(rows).toHaveLength(3);
    const keys = undated.map((r) => `S${r.seasonNumber}E${r.episodeNumber}`);
    expect(keys.toSorted((a, b) => a.localeCompare(b))).toEqual(["S1E2", "S2E1"]);
  });

  it("gives a movie one undated play and no second one on a repeat save", async () => {
    const movieId = await addMedia({ tmdbId: 2 });

    await saveEntry("u1", movieId, { filedStatus: "completed" });
    const again = await saveEntry("u1", movieId, { filedStatus: "completed" });

    expect(again.ok && again.value.watchedEpisodeCount).toBe(1);
    expect(await plays(movieId)).toEqual([
      { seasonNumber: null, episodeNumber: null, watchedOn: null },
    ]);
  });

  it("leaves plays alone for any other status", async () => {
    const movieId = await addMedia({ tmdbId: 3 });

    const result = await saveEntry("u1", movieId, { filedStatus: "planned" });

    expect(result.ok && result.value.watchedEpisodeCount).toBeNull();
    expect(await plays(movieId)).toEqual([]);
  });
});
