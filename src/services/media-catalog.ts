import {
  findMediaByTmdbIds,
  searchLocalMedia,
  type MediaRecord,
  type MediaType,
  upsertMediaFromTmdb,
} from "@/domain/catalog/media";
import { libraryStatuses } from "@/domain/tracking/library-entries";
import {
  fetchTmdbShowTotals,
  fetchTmdbTitle,
  searchTmdb,
  tmdbToken,
  type TmdbMediaResult,
  type TmdbPersonResult,
} from "@/integrations/tmdb";
import { attempt, err, ok, type Result } from "@/result";
import type { TrackingError } from "@/domain/errors";
import type { LibraryStatus } from "@/shared/library-status";
import type { MediaRef } from "@/shared/tracking";

export type MediaSearchResult = TmdbMediaResult & {
  cachedMediaId: string | null;
};

/** What a title is to the member who looks; null outside their library. */
export type InLibrary = { libraryStatus: LibraryStatus | null };

export type CatalogSearch = {
  remoteEnabled: boolean;
  local: Array<MediaRecord & InLibrary>;
  remote: Array<MediaSearchResult & InLibrary>;
  /** TMDB people matching the query; each slug opens /person/{slug}. */
  people: TmdbPersonResult[];
};

export async function searchCatalog(input: {
  query: string;
  limit?: number;
  userId: string | null;
}): Promise<CatalogSearch> {
  // An empty query has nothing to match; report whether remote is wired so the
  // search page can tailor its empty state without importing the token check.
  const remoteEnabled = Boolean(tmdbToken());
  if (!input.query.trim()) {
    return { remoteEnabled, local: [], remote: [], people: [] };
  }

  const limit = input.limit ?? 20;
  const [local, { titles: remote, people }] = await Promise.all([
    searchLocalMedia(input.query, limit),
    remoteEnabled ? searchTmdb({ query: input.query, limit }) : { titles: [], people: [] },
  ]);
  const cachedRows = await findMediaByTmdbIds(
    remote.map((item) => ({ mediaType: item.mediaType, tmdbId: item.tmdbId })),
  );
  const cachedMap = new Map(cachedRows.map((row) => [`${row.mediaType}:${row.tmdbId}`, row.id]));
  const statuses = input.userId
    ? await libraryStatuses(input.userId, [
        ...local.map((row) => row.id),
        ...cachedRows.map((row) => row.id),
      ])
    : null;
  const statusOf = (mediaId: string | null) => (mediaId && statuses?.get(mediaId)) || null;

  return {
    remoteEnabled,
    local: local.map((row) => ({ ...row, libraryStatus: statusOf(row.id) })),
    remote: remote.map((item) => {
      const cachedMediaId = cachedMap.get(`${item.mediaType}:${item.tmdbId}`) ?? null;
      return { ...item, cachedMediaId, libraryStatus: statusOf(cachedMediaId) };
    }),
    people,
  };
}

function validateCacheInput(input: unknown) {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid payload");
  }

  const body = input as Record<string, unknown>;

  if (body.mediaType !== "movie" && body.mediaType !== "show") {
    throw new Error("mediaType must be movie or show");
  }
  if (typeof body.tmdbId !== "number" || !Number.isInteger(body.tmdbId) || body.tmdbId <= 0) {
    throw new Error("tmdbId must be a positive integer");
  }
  if (typeof body.title !== "string" || body.title.trim() === "") {
    throw new Error("title is required");
  }
  if (typeof body.slug !== "string" || body.slug.trim() === "") {
    throw new Error("slug is required");
  }

  return {
    mediaType: body.mediaType as MediaType,
    tmdbId: body.tmdbId,
    title: body.title.trim(),
    slug: body.slug.trim(),
    originalTitle: typeof body.originalTitle === "string" ? body.originalTitle : null,
    overview: typeof body.overview === "string" ? body.overview : null,
    posterPath: typeof body.posterPath === "string" ? body.posterPath : null,
    backdropPath: typeof body.backdropPath === "string" ? body.backdropPath : null,
    releaseDate: typeof body.releaseDate === "string" ? body.releaseDate : null,
    seasonCount: typeof body.seasonCount === "number" ? body.seasonCount : null,
    episodeCount: typeof body.episodeCount === "number" ? body.episodeCount : null,
    voteAverage: typeof body.voteAverage === "number" ? body.voteAverage : null,
    voteCount: typeof body.voteCount === "number" ? body.voteCount : null,
    popularity: typeof body.popularity === "number" ? body.popularity : null,
  };
}

export async function cacheMediaSelection(input: unknown) {
  const validInput = validateCacheInput(input);
  const showTotals =
    validInput.mediaType === "show" && tmdbToken()
      ? await fetchTmdbShowTotals({ tmdbId: validInput.tmdbId })
      : { seasonCount: validInput.seasonCount, episodeCount: validInput.episodeCount };

  const mediaId = await upsertMediaFromTmdb({
    ...validInput,
    ...showTotals,
  });
  return { mediaId };
}

// A TMDB result outside the catalog links to its slug before anyone caches it.
// The slug ends in the TMDB id but does not say movie or show, so both are
// looked up and the one whose own slug matches is cached.
export async function cacheMediaBySlug(slug: string): Promise<string | null> {
  const tmdbId = Number(slug.slice(slug.lastIndexOf("-") + 1));
  if (!Number.isSafeInteger(tmdbId) || tmdbId <= 0 || !tmdbToken()) return null;

  const candidates = await Promise.all(
    (["movie", "show"] as const).map((mediaType) =>
      fetchTmdbTitle({ mediaType, tmdbId }).catch(() => null),
    ),
  );
  const match = candidates.find((c) => c?.slug === slug);
  return match ? (await cacheMediaSelection(match)).mediaId : null;
}

// Boundary parse for the `media` field of a tracking request. Light shape check
// only; a candidate's deep validation is deferred to cacheMediaSelection.
export function parseMediaRef(value: unknown): Result<MediaRef, TrackingError> {
  if (typeof value === "string") {
    if (value.length === 0) {
      return err({ kind: "invalid_payload", field: "media", reason: "must not be empty" });
    }
    return ok(value);
  }
  if (value && typeof value === "object") {
    return ok(value as MediaRef);
  }
  return err({
    kind: "invalid_payload",
    field: "media",
    reason: "must be a media id or candidate",
  });
}

// Search candidates are cached on demand; bare ids are validated by commands.
export async function resolveMediaId(ref: MediaRef): Promise<Result<string, TrackingError>> {
  if (typeof ref === "string") return ok(ref);
  if (ref.cachedMediaId) return ok(ref.cachedMediaId);
  return attempt(
    cacheMediaSelection(ref).then((cached) => cached.mediaId),
    (cause): TrackingError => ({ kind: "invalid_payload", field: "media", reason: String(cause) }),
  );
}

/** Parses the `media` field of a tracking request and resolves it to a media id. */
export async function resolveMediaRef(value: unknown): Promise<Result<string, TrackingError>> {
  const ref = parseMediaRef(value);
  return ref.ok ? resolveMediaId(ref.value) : ref;
}
