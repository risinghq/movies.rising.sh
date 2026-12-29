import { defineHandler } from "void";
import { logger } from "void/log";
import { fetchWatchOptions } from "@/integrations/tmdb";
import { regionName } from "@/shared/locale";
import type { WatchOptionsHere } from "@/shared/watch-options";

// Where a title can be watched in the visitor's country. A title page is kept at
// the edge for guests of every country, so the page asks for this by itself.
export const GET = defineHandler(async (c) => {
  const mediaType = c.req.query("type");
  const tmdbId = Number(c.req.query("tmdbId"));
  if ((mediaType !== "movie" && mediaType !== "show") || !Number.isInteger(tmdbId) || tmdbId < 1) {
    return c.json({ error: "a type and a tmdbId are required" }, 400);
  }

  const country = visitorCountry(c.req.raw);
  if (!country) return c.json({ country: null, options: null } satisfies WatchOptionsHere);

  try {
    const options = await fetchWatchOptions({ mediaType, tmdbId }, country);
    c.header("Cache-Control", "private, max-age=3600");
    return c.json({ country: regionName(country), options } satisfies WatchOptionsHere);
  } catch (error) {
    logger.warn("watch options failed", { mediaType, tmdbId, country, error: String(error) });
    return c.json({ error: "tmdb_unavailable" }, 502);
  }
});

/** Cloudflare says XX when it cannot tell, and T1 for Tor. */
function visitorCountry(request: Request): string | null {
  const { cf } = request as { cf?: { country?: string | null } };
  const country = cf?.country;
  return country && country !== "XX" && country !== "T1" ? country : null;
}
