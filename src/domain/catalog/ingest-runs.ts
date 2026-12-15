import { and, count, desc, eq, gte, isNotNull, isNull, lt, min, or, sum } from "drizzle-orm";
import { db } from "void/db";
import { ingestRuns, media } from "@schema";

export type IngestRunKind = "reconcile" | "index-title" | "reconcile-now";

type IngestRunRecord = typeof ingestRuns.$inferSelect;

export async function recordIngestRun(run: {
  kind: IngestRunKind;
  actorId?: string;
  count: number;
  detail?: string;
}): Promise<void> {
  await db.insert(ingestRuns).values({
    id: crypto.randomUUID(),
    kind: run.kind,
    actorId: run.actorId ?? null,
    count: run.count,
    detail: run.detail ?? null,
    createdAt: Date.now(),
  });
}

export async function listIngestRuns(limit: number): Promise<IngestRunRecord[]> {
  return db.select().from(ingestRuns).orderBy(desc(ingestRuns.createdAt)).limit(limit);
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Titles queued for refresh over the last 24 hours, by any trigger. */
export async function queuedLastDay(): Promise<number> {
  const [row] = await db
    .select({ n: sum(ingestRuns.count) })
    .from(ingestRuns)
    .where(gte(ingestRuns.createdAt, Date.now() - DAY_MS));
  return Number(row?.n ?? 0);
}

type CatalogOverview = {
  indexed: number;
  known: number;
  due: number;
  failed: number;
  oldestDueAt: number | null;
  queuedLastDay: number;
};

export async function catalogOverview(ttlMs: number): Promise<CatalogOverview> {
  const cutoff = Date.now() - ttlMs;
  const [tiers, due, failed, queued] = await Promise.all([
    db.select({ tier: media.tier, n: count() }).from(media).groupBy(media.tier),
    db
      .select({ n: count(), oldest: min(media.detailsHydratedAt) })
      .from(media)
      .where(
        and(
          eq(media.tier, "indexed"),
          or(isNull(media.detailsHydratedAt), lt(media.detailsHydratedAt, cutoff)),
        ),
      ),
    db
      .select({ n: count() })
      .from(media)
      .where(and(eq(media.tier, "indexed"), isNotNull(media.detailsError))),
    queuedLastDay(),
  ]);
  const of = (tier: string) => tiers.find((row) => row.tier === tier)?.n ?? 0;
  return {
    indexed: of("indexed"),
    known: of("known"),
    due: due[0]?.n ?? 0,
    failed: failed[0]?.n ?? 0,
    oldestDueAt: due[0]?.oldest ?? null,
    queuedLastDay: queued,
  };
}
