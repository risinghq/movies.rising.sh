import { findMediaBySlug, promoteMedia } from "@/domain/catalog/media";
import { catalogOverview, listIngestRuns, recordIngestRun } from "@/domain/catalog/ingest-runs";
import { DETAILS_TTL_MS } from "@/domain/hydration";
import { enqueueMediaDetails, reconcileMediaDetails } from "@/services/media-hydration";

const RECENT_RUNS = 20;

export async function adminOverview() {
  const [overview, runs] = await Promise.all([
    catalogOverview(DETAILS_TTL_MS),
    listIngestRuns(RECENT_RUNS),
  ]);
  return { overview, runs };
}

/** Indexes one stored title and queues its refresh. Returns false when the slug is unknown. */
export async function indexTitle(slug: string, actorId: string): Promise<boolean> {
  const found = await findMediaBySlug(slug);
  if (!found) return false;
  await promoteMedia(found.id);
  await enqueueMediaDetails([found.id]);
  await recordIngestRun({ kind: "index-title", actorId, count: 1, detail: slug });
  return true;
}

export async function reconcileNow(actorId: string): Promise<number> {
  const count = await reconcileMediaDetails();
  await recordIngestRun({ kind: "reconcile-now", actorId, count });
  return count;
}

export async function reconcileScheduled(): Promise<number> {
  const count = await reconcileMediaDetails();
  if (count > 0) await recordIngestRun({ kind: "reconcile", count });
  return count;
}
