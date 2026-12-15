import { eq } from "drizzle-orm";
import { db } from "void/db";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { media } from "@schema";
import { recordIngestRun } from "@/domain/catalog/ingest-runs";
import { resetDb } from "@/test/d1";
import { addMedia } from "@/test/fixtures";
import { adminOverview, indexTitle, reconcileNow, reconcileScheduled } from "./catalog-admin";

const queue = vi.hoisted(() => ({
  send: vi.fn<(message: unknown) => Promise<void>>(),
  sendBatch: vi.fn<(messages: unknown[]) => Promise<void>>(),
}));
vi.mock("void/queues", () => ({ queues: { "media-hydration": queue } }));
vi.mock("@/integrations/tmdb", () => ({ tmdbToken: () => "token" }));

beforeEach(async () => {
  await resetDb();
  queue.send.mockReset();
  queue.sendBatch.mockReset();
});

describe("indexing a title", () => {
  it("promotes a known title, queues it and logs the actor", async () => {
    const id = await addMedia({ tmdbId: 7, tier: "known" });

    expect(await indexTitle("movie-7", "admin-1")).toBe(true);

    const [row] = await db.select().from(media).where(eq(media.id, id));
    expect(row?.tier).toBe("indexed");
    expect(queue.sendBatch).toHaveBeenCalledWith([
      { body: { kind: "media-details", mediaId: id } },
    ]);
    const { runs } = await adminOverview();
    expect(runs).toMatchObject([{ kind: "index-title", actorId: "admin-1", detail: "movie-7" }]);
  });

  it("reports an unknown slug without queueing or logging", async () => {
    expect(await indexTitle("movie-404", "admin-1")).toBe(false);
    expect(queue.sendBatch).not.toHaveBeenCalled();
    expect((await adminOverview()).runs).toEqual([]);
  });
});

describe("daily queue budget", () => {
  it("pauses the schedule once the last day's runs reach the budget", async () => {
    await addMedia({ tmdbId: 1 });
    await recordIngestRun({ kind: "reconcile-now", actorId: "admin-1", count: 6000 });

    expect(await reconcileScheduled()).toBe(0);
    expect((await adminOverview()).overview.queuedLastDay).toBe(6000);
  });
});

describe("refresh runs", () => {
  it("logs a manual run with its actor, even when nothing is due", async () => {
    expect(await reconcileNow("admin-1")).toBe(0);
    expect((await adminOverview()).runs).toMatchObject([
      { kind: "reconcile-now", actorId: "admin-1", count: 0 },
    ]);
  });

  it("logs a scheduled run only when it queued titles", async () => {
    expect(await reconcileScheduled()).toBe(0);
    expect((await adminOverview()).runs).toEqual([]);

    await addMedia({ tmdbId: 1 });
    expect(await reconcileScheduled()).toBe(1);
    expect((await adminOverview()).runs).toMatchObject([
      { kind: "reconcile", actorId: null, count: 1 },
    ]);
  });
});

describe("overview", () => {
  it("counts tiers and the titles due", async () => {
    await addMedia({ tmdbId: 1 });
    await addMedia({ tmdbId: 2, tier: "known" });
    await addMedia({ tmdbId: 3, tier: "known" });

    const { overview } = await adminOverview();

    expect(overview).toMatchObject({ indexed: 1, known: 2, due: 1, oldestDueAt: null });
  });
});
