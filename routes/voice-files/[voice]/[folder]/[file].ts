import { defineHandler } from "void";
import { storage } from "void/storage";
import { edgeCache } from "@/shared/edge-cache";

const CONTENT_TYPES = new Map([
  ["m4a", "audio/mp4"],
  ["jpg", "image/jpeg"],
]);
// A clip that is cut again gets a new `v` in its address. A face keeps its
// address, so its copy may be a day old.
const CACHE_SECONDS = 24 * 60 * 60;

// Safari plays no audio from a server that ignores Range requests. The edge
// cache answers them for a stored response, so the reply is read back from it.
export const GET = defineHandler(async (c) => {
  const { voice, folder, file } = c.req.param();
  const contentType = CONTENT_TYPES.get(file.split(".").at(-1) ?? "");
  if (!contentType) return c.notFound();

  const cache = edgeCache();
  const hit = await cache?.match(c.req.raw);
  if (hit) return hit;

  const object = await storage.get(`voices/${voice}/${folder}/${file}`);
  if (!object) return c.notFound();

  const response = new Response(object.body, {
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(object.size),
      "Cache-Control": `public, max-age=${CACHE_SECONDS}`,
    },
  });
  if (!cache) return response;
  await cache.put(c.req.url, response.clone()).catch(() => undefined);
  return (await cache.match(c.req.raw)) ?? response;
});
