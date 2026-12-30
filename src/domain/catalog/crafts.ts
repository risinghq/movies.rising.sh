import { and, asc, count, eq, inArray, min, sql } from "drizzle-orm";
import { db } from "void/db";
import { craftPeople, crewCredits, media, people } from "@schema";
import { insertChunks, runBatch, selectByIds } from "@/db/kernel";
import { CRAFTS, type Craft } from "@/shared/crafts";
import { listTitles } from "./media";

// Films that many people have rated. Below this the order follows how complete
// TMDB's credits are, not the work.
const MIN_VOTES = 2000;
const MIN_FILMS = 3;
const PEOPLE_PER_CRAFT = 24;
const FILMS_PER_PERSON = 4;

type RankedRow = { craft: string; person_id: string; place: number; media_ids: string };

/**
 * The people of each craft, ordered by their work on the films most rated. The
 * square root keeps one very large film from outweighing a career.
 *
 * It reads the credits of every well-known film, about a million rows, so only a
 * schedule may call it. The `cross join` keeps SQLite on that path: from the
 * films to their credits, never through all four million credits.
 */
async function rankPeople(): Promise<RankedRow[]> {
  const slugOfJob = sql.join(
    CRAFTS.map(
      (craft: Craft) => sql`when ${inArray(crewCredits.job, [...craft.jobs])} then ${craft.slug}`,
    ),
    sql` `,
  );

  return db.all<RankedRow>(sql`
    with work as (
      select distinct
        case ${slugOfJob} end as craft,
        ${crewCredits.personId} as person_id,
        ${media.id} as media_id,
        ${media.voteCount} as votes
      from ${media} cross join ${crewCredits} on ${crewCredits.mediaId} = ${media.id}
      where ${media.mediaType} = 'movie' and ${media.voteCount} >= ${MIN_VOTES}
    ),
    ranked as (
      select
        craft,
        person_id,
        json_group_array(media_id order by votes desc) as media_ids,
        row_number() over (partition by craft order by sum(sqrt(votes)) desc, person_id) as place
      from work
      where craft is not null
      group by craft, person_id
      having count(*) >= ${MIN_FILMS}
    )
    select craft, person_id, place, media_ids from ranked where place <= ${PEOPLE_PER_CRAFT}
  `);
}

export async function rankCrafts(now: number): Promise<number> {
  const rows = (await rankPeople()).map((row) => ({
    craft: row.craft,
    place: row.place,
    personId: row.person_id,
    mediaIds: (JSON.parse(row.media_ids) as string[]).slice(0, FILMS_PER_PERSON),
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
