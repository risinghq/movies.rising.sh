import { defineHandler } from "void";
import { proxiedImageSource } from "@/shared/tmdb-image";

// TMDB image paths never change content, so the response is immutable.
const CACHE_SECONDS = 30 * 24 * 60 * 60;

function edgeCache(): Cache | undefined {
  return (globalThis as { caches?: { default?: Cache } }).caches?.default;
}

export const GET = defineHandler(async (c) => {
  const source = proxiedImageSource(c.req.param("size"), c.req.param("file"));
  if (!source) return c.notFound();

  const cache = edgeCache();
  const hit = await cache?.match(c.req.url);
  if (hit) return hit;

  const upstream = await fetch(source);
  if (!upstream.ok) return c.notFound();

  const response = new Response(upstream.body, {
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "image/jpeg",
      "Cache-Control": `public, max-age=${CACHE_SECONDS}, immutable`,
    },
  });
  await cache?.put(c.req.url, response.clone()).catch(() => undefined);
  return response;
});
