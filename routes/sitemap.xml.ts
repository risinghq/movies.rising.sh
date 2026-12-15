import { defineHandler } from "void";
import { listIndexedSlugs } from "@/domain/catalog/media";

// The sitemap protocol allows 50,000 URLs per file.
const MAX_URLS = 50_000;
const CACHE_SECONDS = 60 * 60;

export const GET = defineHandler(async (c) => {
  const origin = new URL(c.req.url).origin;
  const slugs = await listIndexedSlugs(MAX_URLS);
  const urls = slugs.map(
    (slug) => `<url><loc>${origin}/media/${encodeURIComponent(slug)}</loc></url>`,
  );
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`;
  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": `public, max-age=${CACHE_SECONDS}`,
    },
  });
});
