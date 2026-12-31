import { findMediaByTmdbIds } from "@/domain/catalog/media";
import { STUDIO_GROUPS, STUDIOS, type Studio } from "@/shared/studios";

/** Studios with the pictures of the titles that show what each is like. */
export async function loadStudioTiles(studios: readonly Studio[]) {
  const titles = await findMediaByTmdbIds(studios.flatMap((studio) => studio.proof));

  return studios.map(({ tmdbId, name, line, about, proof }) => ({
    tmdbId,
    name,
    line,
    about,
    proof: proof.flatMap(({ mediaType, tmdbId: titleId, note }) => {
      const title = titles.find(
        (candidate) => candidate.mediaType === mediaType && candidate.tmdbId === titleId,
      );
      if (!title) return [];

      const { slug, posterPath, backdropPath } = title;
      return [{ slug, title: title.title, posterPath, backdropPath, note }];
    }),
  }));
}

export type StudioTile = Awaited<ReturnType<typeof loadStudioTiles>>[number];

export async function loadStudioGroups() {
  const tiles = await loadStudioTiles(STUDIOS);
  const byId = new Map(tiles.map((tile) => [tile.tmdbId, tile]));

  return STUDIO_GROUPS.map(({ title, hint, studios }) => ({
    title,
    hint,
    studios: studios.flatMap(({ tmdbId }) => byId.get(tmdbId) ?? []),
  }));
}
