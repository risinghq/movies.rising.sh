/** Cloudflare's cache where the Worker runs, which a deploy leaves full. Unit tests have none. */
export function edgeCache(): Cache | undefined {
  return (globalThis as { caches?: { default?: Cache } }).caches?.default;
}
