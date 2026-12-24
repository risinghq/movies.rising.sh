/** Cloudflare's cache at the visitor's location. Unit tests have none. */
export function edgeCache(): Cache | undefined {
  return (globalThis as { caches?: { default?: Cache } }).caches?.default;
}
