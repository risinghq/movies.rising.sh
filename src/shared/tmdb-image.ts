// TMDB serves every image from one CDN with the size baked into the path:
// https://image.tmdb.org/t/p/{size}{path}.

const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

const SIZES = ["w92", "w185", "w300", "w342", "w500", "w780", "w1280", "h632", "original"] as const;

export type TmdbImageSize = (typeof SIZES)[number];

export function tmdbImage(path: string, size: TmdbImageSize): string {
  return `${TMDB_IMAGE_BASE}/${size}${path}`;
}

export function proxiedImage(path: string, size: TmdbImageSize): string {
  return `/img/${size}${path}`;
}

const FILE_PATTERN = /^[A-Za-z0-9_-]+\.(jpg|png)$/;

// The CDN sends no CORS headers, so a canvas that draws its images taints and
// cannot export. The site serves them itself from /img/{size}/{file}.
// The only upstream URL the proxy will build. Anything else is not an image TMDB
// gave us, so it is refused rather than fetched.
export function proxiedImageSource(
  size: string | undefined,
  file: string | undefined,
): string | null {
  const known = SIZES.find((candidate) => candidate === size);
  return known && file && FILE_PATTERN.test(file) ? tmdbImage(`/${file}`, known) : null;
}
