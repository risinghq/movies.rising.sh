import { and, count, desc, eq, isNull, lt, min, or } from "drizzle-orm";
import { db } from "void/db";
import { ingestRuns, media } from "@schema";

export type IngestRunKind = "reconcile" | "index-title" | "reconcile-now";

export type IngestRunRecord = typeof ingestRuns.$inferSelect;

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

export type CatalogOverview = {
  indexed: number;
  known: number;
  due: number;
  oldestDueAt: number | null;
};

export async function catalogOverview(ttlMs: number): Promise<CatalogOverview> {
  const cutoff = Date.now() - ttlMs;
  const [tiers, due] = await Promise.all([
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
  ]);
  const of = (tier: string) => tiers.find((row) => row.tier === tier)?.n ?? 0;
  return {
    indexed: of("indexed"),
    known: of("known"),
    due: due[0]?.n ?? 0,
    oldestDueAt: due[0]?.oldest ?? null,
  };
}
