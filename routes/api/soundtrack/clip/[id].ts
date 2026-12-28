import { defineHandler } from "void";
import { previewUrl } from "@/domain/soundtrack/deezer";
import { edgeCache } from "@/shared/edge-cache";

const CACHE_SECONDS = 24 * 60 * 60;

// The clip is served from here, not from Deezer's signed URL: the URL expires,
// and Safari will not play audio from a server that ignores Range requests,
// which the edge cache answers for a stored response.
export const GET = defineHandler(async (c) => {
  const id = c.req.param("id");
  if (!id || !/^\d{1,12}$/.test(id)) return c.notFound();

  const cache = edgeCache();
  const hit = await cache?.match(c.req.raw);
  if (hit) return hit;

  const source = await previewUrl(Number(id)).catch(() => null);
  if (!source) return c.notFound();
  const upstream = await fetch(source);
  if (!upstream.ok) return c.notFound();

  const response = new Response(upstream.body, {
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": `public, max-age=${CACHE_SECONDS}`,
    },
  });
  if (!cache) return response;
  await cache.put(c.req.url, response.clone()).catch(() => undefined);
  return (await cache.match(c.req.raw)) ?? response;
});
