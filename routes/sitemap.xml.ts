import { defineHandler } from "void";
import { listIndexedSlugs } from "@/domain/catalog/media";
import { listPostPaths, listVoices } from "@/domain/voices/voices";
import { companySlug } from "@/shared/company";
import { CRAFTS, CRAFTS_PATH, craftPath } from "@/shared/crafts";
import { STUDIOS, STUDIOS_PATH } from "@/shared/studios";
import { PICKS_PATH } from "@/shared/voices";

// The sitemap protocol allows 50,000 URLs per file.
const MAX_URLS = 50_000;
const CACHE_SECONDS = 60 * 60;

export const GET = defineHandler(async (c) => {
  const origin = new URL(c.req.url).origin;
  const [voices, postPaths] = await Promise.all([listVoices(), listPostPaths()]);
  const sitePaths = [
    "/explore",
    PICKS_PATH,
    CRAFTS_PATH,
    ...CRAFTS.map((craft) => craftPath(craft.slug)),
    STUDIOS_PATH,
    ...STUDIOS.map(({ tmdbId }) => `/company/${companySlug("company", tmdbId)}`),
    ...voices.map((voice) => `/voices/${voice.slug}`),
    ...postPaths,
  ];
  const slugs = await listIndexedSlugs(MAX_URLS - sitePaths.length);
  const mediaPaths = slugs.map((slug) => `/media/${encodeURIComponent(slug)}`);
  const urls = [...sitePaths, ...mediaPaths].map(
    (path) => `<url><loc>${origin}${path}</loc></url>`,
  );
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`;
  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": `public, max-age=${CACHE_SECONDS}`,
    },
  });
});
