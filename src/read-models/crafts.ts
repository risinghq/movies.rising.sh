import { crewByMedia } from "@/domain/catalog/credits";
import { listCraftPeople, whoDid } from "@/domain/catalog/crafts";
import { findMediaByTmdbIds } from "@/domain/catalog/media";
import { bestKnownGuests } from "@/domain/voices/people";
import { listVoices } from "@/domain/voices/voices";
import { CRAFT_GROUPS, CRAFTS, type Craft } from "@/shared/crafts";
import { sql } from "drizzle-orm";

const GUESTS = 8;

/** Each craft with the picture of one film, and who did the craft on it. */
export async function loadCraftTiles(crafts: readonly Craft[]) {
  const films = await findMediaByTmdbIds(
    crafts.map((craft) => ({ mediaType: "movie", tmdbId: craft.filmTmdbId })),
  );
  if (films.length === 0) return crafts.map((craft) => toTile(craft, undefined, []));

  const ids = sql`(${sql.join(
    films.map((film) => sql`${film.id}`),
    sql`, `,
  )})`;
  const crew = await crewByMedia(
    ids,
    crafts.flatMap((craft) => craft.jobs),
  );

  return crafts.map((craft) => {
    const film = films.find((candidate) => candidate.tmdbId === craft.filmTmdbId);
    const names = crew
      .filter((row) => row.mediaId === film?.id && craft.jobs.includes(row.job))
      .map((row) => row.name);
    return toTile(craft, film, [...new Set(names)]);
  });
}

type Film = Awaited<ReturnType<typeof findMediaByTmdbIds>>[number];

function toTile({ slug, name, about }: Craft, film: Film | undefined, people: string[]) {
  return {
    slug,
    name,
    about,
    film: film && {
      title: film.title,
      slug: film.slug,
      posterPath: film.posterPath,
      backdropPath: film.backdropPath,
    },
    people,
  };
}

export type CraftTile = Awaited<ReturnType<typeof loadCraftTiles>>[number];

/** Every craft as a tile, under the part its people play in a film. */
export async function loadCraftGroups() {
  const tiles = await loadCraftTiles(CRAFTS);
  const bySlug = new Map(tiles.map((tile) => [tile.slug, tile]));

  return CRAFT_GROUPS.map(({ title, hint, crafts }) => ({
    title,
    hint,
    crafts: crafts.flatMap(({ slug }) => bySlug.get(slug) ?? []),
  }));
}

/** The guests of every show who do this craft themselves. */
async function listCraftGuests(craft: Craft) {
  const voices = await listVoices();
  const guestIds = voices.flatMap((voice) => voice.guests.map((guest) => guest.personTmdbId));
  const skilled = await whoDid(craft, guestIds);
  return bestKnownGuests(voices, (guest) => skilled.has(guest.personTmdbId)).slice(0, GUESTS);
}

export async function loadCraftPage(craft: Craft) {
  const [[tile], people, guests] = await Promise.all([
    loadCraftTiles([craft]),
    listCraftPeople(craft.slug),
    listCraftGuests(craft),
  ]);
  return { craft: tile, people, guests };
}
