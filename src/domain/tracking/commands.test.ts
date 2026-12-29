import { beforeEach, describe, expect, it } from "vite-plus/test";
import { db } from "void/db";
import { eq } from "drizzle-orm";
import { watchEvents } from "@schema";
import { resetDb } from "@/test/d1";
import { addMedia, addUser } from "@/test/fixtures";
import { runBatch } from "@/db/kernel";
import { mediaEpisodesWrite } from "@/domain/catalog/episodes";
import { recordWatch, saveEntry, undoWatch, unwatchEpisode } from "./commands";
import { findEntry, libraryStatuses } from "./library-entries";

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

  it("dates the finish once and clears it when the title leaves completed", async () => {
    const movieId = await addMedia({ tmdbId: 4 });

    const completedAt = async () => {
      const found = await findEntry("u1", movieId);
      return found.ok ? found.value?.completedAt : undefined;
    };
    await saveEntry("u1", movieId, { filedStatus: "completed" });
    const first = await completedAt();
    await saveEntry("u1", movieId, { score100: 80 });
    const kept = await completedAt();
    await saveEntry("u1", movieId, { filedStatus: "watching" });
    const cleared = await completedAt();

    expect(first).toBeTypeOf("number");
    expect(kept).toBe(first);
    expect(cleared).toBeNull();
  });

  it("leaves plays alone for any other status", async () => {
    const movieId = await addMedia({ tmdbId: 3 });

    const result = await saveEntry("u1", movieId, { filedStatus: "planned" });

    expect(result.ok && result.value.watchedEpisodeCount).toBeNull();
    expect(await plays(movieId)).toEqual([]);
  });
});

describe("recordWatch", () => {
  it("refiles a paused show as watching", async () => {
    const showId = await addMedia({ mediaType: "show", tmdbId: 4 });
    await runBatch(mediaEpisodesWrite(showId, [episode(1, 1), episode(1, 2)]));
    await saveEntry("u1", showId, { filedStatus: "paused", score100: 70 });

    const result = await recordWatch("u1", showId);

    expect(result.ok && result.value.entry.filedStatus).toBe("watching");
    const stored = await findEntry("u1", showId);
    expect(stored.ok && stored.value).toMatchObject({ filedStatus: "watching", score100: 70 });
  });

  it("keeps a planned movie's filed status", async () => {
    const movieId = await addMedia({ tmdbId: 5 });
    await saveEntry("u1", movieId, { filedStatus: "planned" });

    await recordWatch("u1", movieId);

    const stored = await findEntry("u1", movieId);
    expect(stored.ok && stored.value?.filedStatus).toBe("planned");
  });

  it("refuses an episode on a movie and logs no play", async () => {
    const movieId = await addMedia({ tmdbId: 6 });

    const result = await recordWatch("u1", movieId, { seasonNumber: 1, episodeNumber: 1 });

    expect(result).toMatchObject({
      ok: false,
      error: { kind: "wrong_media_type", expected: "show", actual: "movie" },
    });
    expect(await plays(movieId)).toEqual([]);
  });
});

describe("undoWatch", () => {
  it("takes back the one play it names, and only from its owner", async () => {
    await addUser({ id: "u2" });
    const showId = await addMedia({ mediaType: "show", tmdbId: 9 });
    await runBatch(mediaEpisodesWrite(showId, [episode(1, 1), episode(1, 2)]));
    await recordWatch("u1", showId);
    const second = await recordWatch("u1", showId);
    if (!second.ok) throw new Error("the play was not logged");

    const byOther = await undoWatch("u2", showId, second.value.watchId);
    expect(byOther.ok).toBe(true);
    expect(await plays(showId)).toHaveLength(2);

    const undone = await undoWatch("u1", showId, second.value.watchId);
    expect(undone.ok && undone.value.watchedEpisodeCount).toBe(1);
    expect((await plays(showId)).map((row) => row.episodeNumber)).toEqual([1]);
  });
});

describe("libraryStatuses", () => {
  it("gives what the plays say, not only what was filed", async () => {
    const film = await addMedia({ tmdbId: 10 });
    const show = await addMedia({ mediaType: "show", tmdbId: 11 });
    const outside = await addMedia({ tmdbId: 12 });
    await runBatch(mediaEpisodesWrite(show, [episode(1, 1), episode(1, 2)]));
    await recordWatch("u1", film);
    await recordWatch("u1", show);

    const statuses = await libraryStatuses("u1", [film, show, outside]);

    expect(Object.fromEntries(statuses)).toEqual({ [film]: "completed", [show]: "watching" });
  });
});

describe("unwatchEpisode", () => {
  it("refuses a movie and keeps its play", async () => {
    const movieId = await addMedia({ tmdbId: 7 });
    await recordWatch("u1", movieId);

    const result = await unwatchEpisode("u1", movieId, { seasonNumber: 1, episodeNumber: 1 });

    expect(result).toMatchObject({ ok: false, error: { kind: "wrong_media_type" } });
    expect(await plays(movieId)).toHaveLength(1);
  });

  it("removes the plays of one episode of a show", async () => {
    const showId = await addMedia({ mediaType: "show", tmdbId: 8 });
    await runBatch(mediaEpisodesWrite(showId, [episode(1, 1), episode(1, 2)]));
    await recordWatch("u1", showId, { seasonNumber: 1, episodeNumber: 1 });
    await recordWatch("u1", showId, { seasonNumber: 1, episodeNumber: 2 });

    const result = await unwatchEpisode("u1", showId, { seasonNumber: 1, episodeNumber: 1 });

    expect(result.ok && result.value.watchedEpisodeCount).toBe(1);
    const rows = await plays(showId);
    expect(rows.map((r) => `S${r.seasonNumber}E${r.episodeNumber}`)).toEqual(["S1E2"]);
  });
});
