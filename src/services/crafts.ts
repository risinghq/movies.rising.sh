import { craftsRankedAt, rankCrafts } from "@/domain/catalog/crafts";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Ranks the crafts when a week has passed. Returns how many people are listed, or null if it was early. */
export async function refreshCrafts(now = Date.now()): Promise<number | null> {
  const rankedAt = await craftsRankedAt();
  if (rankedAt !== null && now - rankedAt < WEEK_MS) return null;
  return rankCrafts(now);
}
