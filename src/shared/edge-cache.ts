/** Cloudflare's cache where the Worker runs, which a deploy leaves full. Unit tests have none. */
export function edgeCache(): Cache | undefined {
  return (globalThis as { caches?: { default?: Cache } }).caches?.default;
}

const SHARED_SECONDS = 60 * 60;

/**
 * What is the same for every visitor, read once an hour in each place the Worker
 * runs. The key names the build, because the next one may read another shape.
 * `load` must return plain JSON and read nothing of the user.
 */
export async function sharedRead<T>(name: string, load: () => Promise<T>): Promise<T> {
  const cache = edgeCache();
  const key = `https://shared-read.internal/${import.meta.env.BUILD_ID}/${name}`;
  const hit = await cache?.match(key);
  if (hit) return hit.json() as Promise<T>;

  const value = await load();
  const headers = { "Cache-Control": `public, max-age=${SHARED_SECONDS}` };
  await cache?.put(key, Response.json(value, { headers })).catch(() => undefined);
  return value;
}
