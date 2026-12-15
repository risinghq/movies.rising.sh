// A successful hydration clears the error, so a set error always means the most
// recent attempt failed.

import type { HydrationState } from "@/shared/hydration";

export const DETAILS_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const EPISODES_TTL_MS = DETAILS_TTL_MS;

export function hydrationState(
  hydratedAt: number | null,
  error: string | null,
  ttlMs: number,
): HydrationState {
  if (hydratedAt === null) return error ? "failed" : "stub";
  // Stored data outlives a failed refresh; only the TTL decides stale.
  return Date.now() - hydratedAt < ttlMs ? "fresh" : "stale";
}

// D1 bills every row written, indexes included, so a refresh that finds nothing
// new must write nothing but the freshness marker. A refresh compares this
// digest of the fetched content with the stored one before it rewrites rows.
export async function contentDigest(content: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(content));
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function summarizeCause(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}
