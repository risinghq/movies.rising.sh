import { hostsOf } from "@/domain/voices/people";
import { listNewestPicks } from "@/domain/voices/voices";

const FILMS = 4;

/** People of film with the films they chose last, the newest list first. */
export async function loadPickTiles(limit?: number) {
  const picks = await listNewestPicks(limit);

  return picks.map(({ voice, films }) => ({
    slug: voice.slug,
    name: voice.name,
    people: hostsOf(voice),
    films: films.slice(0, FILMS).map(({ title, posterPath, backdropPath }) => ({
      title,
      posterPath,
      backdropPath,
    })),
  }));
}

export type PickTile = Awaited<ReturnType<typeof loadPickTiles>>[number];
