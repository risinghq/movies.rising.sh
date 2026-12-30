import { and, asc, count, desc, eq, inArray, min, sql } from "drizzle-orm";
import { db } from "void/db";
import { craftPeople, crewCredits, media, people, wellKnown } from "@schema";
import { insertChunks, PARAM_CAP, runBatch, selectByIds } from "@/db/kernel";
import { chunk } from "@/shared/chunk";
import { CRAFTS, type Craft } from "@/shared/crafts";
import { listTitles } from "./media";

const MIN_FILMS = 3;
const PEOPLE_PER_CRAFT = 24;
const FILMS_PER_PERSON = 4;
const REST_MS = 200;

type Film = { id: string; votes: number };
type Credit = { mediaId: string; personId: string; job: string };

/**
 * Films that many people have rated, the most rated first. With fewer votes the
 * order would follow how complete the credits of TMDB are, not the work.
 */
async function listWellKnownFilms(): Promise<Film[]> {
  const rows = await db
    .select({ id: media.id, votes: media.voteCount })
    .from(media)
    .where(and(eq(media.mediaType, "movie"), wellKnown))
    .orderBy(desc(media.voteCount), asc(media.id));
  return rows.map(({ id, votes }) => ({ id, votes: votes ?? 0 }));
}

const rest = () => new Promise((resolve) => setTimeout(resolve, REST_MS));

/**
 * The credits that belong to a craft. These films have about half a million
 * credits: read in one statement or all at once, they overload D1, which then
 * fails the visitors too. So the batches are small, with a rest after each.
 */
async function listCraftCredits(films: Film[]): Promise<Credit[]> {
  const jobs = CRAFTS.flatMap((craft: Craft) => [...craft.jobs]);
  const ids = films.map((film) => film.id);
  const credits: Credit[] = [];

  for (const batch of chunk(ids, PARAM_CAP - jobs.length)) {
    const rows = await db
      .select({
        mediaId: crewCredits.mediaId,
        personId: crewCredits.personId,
        job: crewCredits.job,
      })
      .from(crewCredits)
      .where(and(inArray(crewCredits.mediaId, batch), inArray(crewCredits.job, jobs)));
    credits.push(...rows);
    await rest();
  }
  return credits;
}

/**
 * The people of a craft, ordered by their work on the films most rated. The
 * square root keeps one very large film from outweighing a career.
 */
function rankPeople(craft: Craft, credits: Credit[], films: Film[]) {
  const worked = new Map<string, Set<string>>();
  for (const { personId, mediaId, job } of credits) {
    if (!craft.jobs.includes(job)) continue;
    worked.set(personId, (worked.get(personId) ?? new Set()).add(mediaId));
  }

  const votes = new Map(films.map((film) => [film.id, film.votes]));
  const weigh = (ids: Set<string>) =>
    [...ids].reduce((sum, id) => sum + Math.sqrt(votes.get(id) ?? 0), 0);

  return [...worked]
    .filter(([, ids]) => ids.size >= MIN_FILMS)
    .map(([personId, ids]) => ({ personId, ids, weight: weigh(ids) }))
    .sort((a, b) => b.weight - a.weight || a.personId.localeCompare(b.personId))
    .slice(0, PEOPLE_PER_CRAFT)
    .map(({ personId, ids }, index) => ({
      craft: craft.slug,
      place: index + 1,
      personId,
      mediaIds: films
        .filter((film) => ids.has(film.id))
        .slice(0, FILMS_PER_PERSON)
        .map((film) => film.id),
    }));
}

/** Ranks every craft again. It reads for seconds, so only a schedule may call it. */
export async function rankCrafts(now: number): Promise<number> {
  const films = await listWellKnownFilms();
  const credits = await listCraftCredits(films);
  const rows = CRAFTS.flatMap((craft) => rankPeople(craft, credits, films)).map((row) => ({
    ...row,
    rankedAt: now,
  }));

  await runBatch([
    db.delete(craftPeople),
    ...insertChunks(rows, (part) => db.insert(craftPeople).values(part)),
  ]);
  return rows.length;
}

/** When the crafts were last ranked, or null before the first time. */
export async function craftsRankedAt(): Promise<number | null> {
  const [row] = await db.select({ at: min(craftPeople.rankedAt) }).from(craftPeople);
  return row?.at ?? null;
}

/** The people of a craft in order, each with the best-known films they did it on. */
export async function listCraftPeople(slug: string) {
  const rows = await db
    .select({
      name: people.name,
      slug: people.slug,
      profilePath: people.profilePath,
      mediaIds: craftPeople.mediaIds,
    })
    .from(craftPeople)
    .innerJoin(people, eq(craftPeople.personId, people.id))
    .where(eq(craftPeople.craft, slug))
    .orderBy(asc(craftPeople.place));

  const titles = await listTitles(rows.flatMap((row) => row.mediaIds));
  const byId = new Map(titles.map((title) => [title.id, title]));
  return rows.map(({ mediaIds, ...person }) => ({
    ...person,
    films: mediaIds.flatMap((id) => byId.get(id) ?? []),
  }));
}

export type CraftPerson = Awaited<ReturnType<typeof listCraftPeople>>[number];

/** The craft that someone stands highest in, if they are listed in any. */
export async function findCraftOfPerson(personId: string): Promise<string | null> {
  const [row] = await db
    .select({ craft: craftPeople.craft })
    .from(craftPeople)
    .where(eq(craftPeople.personId, personId))
    .orderBy(asc(craftPeople.place))
    .limit(1);
  return row?.craft ?? null;
}

/** Which of these people have done a craft more than once, by their TMDB number. */
export async function whoDid(craft: Craft, personTmdbIds: readonly number[]) {
  const rows = await selectByIds(personTmdbIds, (batch) =>
    db
      .select({ tmdbId: people.tmdbId })
      .from(people)
      .innerJoin(crewCredits, eq(crewCredits.personId, people.id))
      .where(and(inArray(people.tmdbId, batch), inArray(crewCredits.job, [...craft.jobs])))
      .groupBy(people.tmdbId)
      .having(sql`${count()} > 1`),
  );
  return new Set(rows.map((row) => row.tmdbId));
}
