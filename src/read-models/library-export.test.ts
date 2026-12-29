import { beforeEach, describe, expect, it } from "vite-plus/test";
import { db } from "void/db";
import { watchEvents } from "@schema";
import { addFavoriteMedia } from "@/domain/tracking/favorites";
import { resetDb } from "@/test/d1";
import { addEntry, addMedia, addUser, addWatch } from "@/test/fixtures";
import { exportLibrary } from "./library-export";

const userId = "viewer";

beforeEach(async () => {
  await resetDb();
  await addUser({ id: userId });
  await addUser({ id: "other" });
});

async function addUndatedPlay(mediaId: string) {
  await db
    .insert(watchEvents)
    .values({ id: crypto.randomUUID(), userId, mediaId, mediaType: "movie", createdAt: 0 });
}

describe("exportLibrary", () => {
  it("holds every title the member filed, watched or favorited, with all its plays", async () => {
    const watched = await addMedia({ tmdbId: 1, title: "Heat" });
    await addEntry({ userId, mediaId: watched, score100: 90 });
    await addWatch({ userId, mediaId: watched, watchedOn: "2026-03-01" });
    await addUndatedPlay(watched);
    const favorite = await addMedia({ tmdbId: 2, title: "Ran" });
    await addFavoriteMedia(userId, favorite);

    const { titles } = await exportLibrary(userId);

    expect(titles).toMatchObject([
      {
        title: "Heat",
        tmdbId: 1,
        status: "completed",
        scoreOutOf100: 90,
        isFavorite: false,
        plays: [
          { watchedAt: null, watchedOn: null },
          { watchedAt: "2026-03-01T12:00:00.000Z", watchedOn: "2026-03-01" },
        ],
      },
      { title: "Ran", status: null, isFavorite: true, plays: [] },
    ]);
  });

  it("leaves out what another member recorded", async () => {
    const mediaId = await addMedia({ tmdbId: 1 });
    await addEntry({ userId: "other", mediaId });
    await addWatch({ userId: "other", mediaId, watchedOn: "2026-03-01" });

    expect((await exportLibrary(userId)).titles).toEqual([]);
  });
});
