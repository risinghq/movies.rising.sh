import { and, asc, desc, eq, inArray, lte, sql } from "drizzle-orm";
import { db } from "void/db";
import { castCredits, crewCredits, people } from "@schema";
import { insertChunks, PARAM_CAP, type Statement, type TitleIds } from "@/db/kernel";
import { chunk } from "@/shared/chunk";
import type { CastInput, CrewInput } from "@/shared/types/metadata";
import type { MediaType } from "./media";
import { toPersonId } from "./people";

function dedupeByCreditId<T extends { creditId: string }>(items: T[]): T[] {
  return Array.from(new Map(items.map((item) => [item.creditId, item])).values());
}

// D1 bills each row written once per index entry, and a credit carries four
// (table, primary key, media and person indexes). Replacing a title's credits
// with delete and insert billed eight rows per credit on every refresh, so a
// refresh now deletes only the credits TMDB dropped and upserts the rest where a
// field differs. An unchanged credit bills nothing (measured on D1: a guarded
// upsert that matches reports rows_written 0).
export async function mediaCreditsWrite(
  mediaId: string,
  cast: CastInput[],
  crew: CrewInput[],
): Promise<Statement[]> {
  const now = Date.now();
  const [storedCast, storedCrew] = await Promise.all([
    db.select({ id: castCredits.id }).from(castCredits).where(eq(castCredits.mediaId, mediaId)),
    db.select({ id: crewCredits.id }).from(crewCredits).where(eq(crewCredits.mediaId, mediaId)),
  ]);

  const castRows = dedupeByCreditId(cast).map((c) => ({
    id: c.creditId,
    mediaId,
    personId: toPersonId(c.personTmdbId),
    character: c.character,
    billingOrder: c.billingOrder,
    episodeCount: c.episodeCount,
    createdAt: now,
    updatedAt: now,
  }));
  const crewRows = dedupeByCreditId(crew).map((c) => ({
    id: c.creditId,
    mediaId,
    personId: toPersonId(c.personTmdbId),
    department: c.department,
    job: c.job,
    episodeCount: c.episodeCount,
    createdAt: now,
    updatedAt: now,
  }));

  return [
    ...deleteDropped(
      castCredits,
      storedCast.map((r) => r.id),
      castRows.map((r) => r.id),
    ),
    ...insertChunks(castRows, (part) =>
      db
        .insert(castCredits)
        .values(part)
        .onConflictDoUpdate({
          target: castCredits.id,
          set: {
            personId: sql`excluded.person_id`,
            character: sql`excluded.character`,
            billingOrder: sql`excluded.billing_order`,
            episodeCount: sql`excluded.episode_count`,
            updatedAt: now,
          },
          setWhere: sql`cast_credits.person_id is not excluded.person_id
            or cast_credits.character is not excluded.character
            or cast_credits.billing_order is not excluded.billing_order
            or cast_credits.episode_count is not excluded.episode_count`,
        }),
    ),
    ...deleteDropped(
      crewCredits,
      storedCrew.map((r) => r.id),
      crewRows.map((r) => r.id),
    ),
    ...insertChunks(crewRows, (part) =>
      db
        .insert(crewCredits)
        .values(part)
        .onConflictDoUpdate({
          target: crewCredits.id,
          set: {
            personId: sql`excluded.person_id`,
            department: sql`excluded.department`,
            job: sql`excluded.job`,
            episodeCount: sql`excluded.episode_count`,
            updatedAt: now,
          },
          setWhere: sql`crew_credits.person_id is not excluded.person_id
            or crew_credits.department is not excluded.department
            or crew_credits.job is not excluded.job
            or crew_credits.episode_count is not excluded.episode_count`,
        }),
    ),
  ];
}

function deleteDropped(
  table: typeof castCredits | typeof crewCredits,
  storedIds: string[],
  freshIds: string[],
): Statement[] {
  const fresh = new Set(freshIds);
  const dropped = storedIds.filter((id) => !fresh.has(id));
  return chunk(dropped, PARAM_CAP).map((part) => db.delete(table).where(inArray(table.id, part)));
}

export type CastRow = {
  id: string;
  mediaId: string;
  personId: string;
  name: string;
  slug: string;
  profilePath: string | null;
  character: string | null;
  billingOrder: number | null;
  episodeCount: number | null;
};

export type CrewRow = {
  id: string;
  mediaId: string;
  personId: string;
  name: string;
  slug: string;
  profilePath: string | null;
  department: string;
  job: string;
  episodeCount: number | null;
};

export type CrewGroup<T> = {
  department: string;
  members: T[];
};

const castColumns = {
  id: castCredits.id,
  mediaId: castCredits.mediaId,
  personId: castCredits.personId,
  name: people.name,
  slug: people.slug,
  profilePath: people.profilePath,
  character: castCredits.character,
  billingOrder: castCredits.billingOrder,
  episodeCount: castCredits.episodeCount,
};

const crewColumns = {
  id: crewCredits.id,
  mediaId: crewCredits.mediaId,
  personId: crewCredits.personId,
  name: people.name,
  slug: people.slug,
  profilePath: people.profilePath,
  department: crewCredits.department,
  job: crewCredits.job,
  episodeCount: crewCredits.episodeCount,
};

// Shows rank by episodes appeared in; movies by billing order.
export async function listCast(
  mediaId: string,
  mediaType: MediaType,
  limit?: number,
): Promise<CastRow[]> {
  const order =
    mediaType === "show"
      ? [desc(castCredits.episodeCount), asc(castCredits.billingOrder)]
      : [asc(castCredits.billingOrder)];

  let query = db
    .select(castColumns)
    .from(castCredits)
    .innerJoin(people, eq(castCredits.personId, people.id))
    .where(eq(castCredits.mediaId, mediaId))
    .orderBy(...order)
    .$dynamic();
  if (limit !== undefined) query = query.limit(limit);
  return query;
}

type KeyCredit = { role: string; people: { name: string; slug: string }[] };

// The names a viewer looks for beside the title. A show changes directors and
// writers from episode to episode, so its creators stand in for both.
const KEY_ROLES: Record<MediaType, { role: string; jobs: string[] }[]> = {
  movie: [
    { role: "directed by", jobs: ["Director"] },
    { role: "written by", jobs: ["Screenplay", "Writer", "Story"] },
    { role: "based on", jobs: ["Novel", "Original Story", "Characters"] },
  ],
  show: [{ role: "created by", jobs: ["Creator"] }],
};

const KEY_CREDIT_LIMIT = 3;

export function keyCredits(rows: CrewRow[], mediaType: MediaType): KeyCredit[] {
  return KEY_ROLES[mediaType].flatMap(({ role, jobs }) => {
    const byPerson = new Map<string, { name: string; slug: string }>();
    for (const row of rows) {
      if (jobs.includes(row.job)) byPerson.set(row.personId, { name: row.name, slug: row.slug });
    }
    const people = [...byPerson.values()].slice(0, KEY_CREDIT_LIMIT);
    return people.length ? [{ role, people }] : [];
  });
}

export async function listKeyCredits(mediaId: string, mediaType: MediaType): Promise<KeyCredit[]> {
  const jobs = KEY_ROLES[mediaType].flatMap((r) => r.jobs);
  const rows = await db
    .select(crewColumns)
    .from(crewCredits)
    .innerJoin(people, eq(crewCredits.personId, people.id))
    .where(and(eq(crewCredits.mediaId, mediaId), inArray(crewCredits.job, jobs)))
    .orderBy(desc(people.popularity), asc(people.name));
  return keyCredits(rows, mediaType);
}

export async function listAllCrew(mediaId: string): Promise<CrewRow[]> {
  return db
    .select(crewColumns)
    .from(crewCredits)
    .innerJoin(people, eq(crewCredits.personId, people.id))
    .where(eq(crewCredits.mediaId, mediaId))
    .orderBy(asc(crewCredits.department), desc(crewCredits.episodeCount), asc(crewCredits.job));
}

// Bulk reads for the wrapped recap, unordered. A title lists hundreds of people and a year
// holds hundreds of titles, so both leave out what the recap never shows.

/** The first `perTitle` actors of each title. */
export async function leadingCastByMedia(titles: TitleIds, perTitle: number): Promise<CastRow[]> {
  const place = sql<number>`row_number() over (
    partition by ${castCredits.mediaId}
    order by ${castCredits.episodeCount} desc nulls last,
      ${castCredits.billingOrder} asc nulls last,
      ${castCredits.id}
  )`;
  const ranked = db
    .select({
      id: castCredits.id,
      mediaId: castCredits.mediaId,
      personId: castCredits.personId,
      character: castCredits.character,
      billingOrder: castCredits.billingOrder,
      episodeCount: castCredits.episodeCount,
      place: place.as("place"),
    })
    .from(castCredits)
    .where(inArray(castCredits.mediaId, titles))
    .as("ranked");

  return db
    .select({
      id: ranked.id,
      mediaId: ranked.mediaId,
      personId: ranked.personId,
      name: people.name,
      slug: people.slug,
      profilePath: people.profilePath,
      character: ranked.character,
      billingOrder: ranked.billingOrder,
      episodeCount: ranked.episodeCount,
    })
    .from(ranked)
    .innerJoin(people, eq(ranked.personId, people.id))
    .where(lte(ranked.place, perTitle));
}

export async function crewByMedia(titles: TitleIds, jobs: readonly string[]): Promise<CrewRow[]> {
  return db
    .select(crewColumns)
    .from(crewCredits)
    .innerJoin(people, eq(crewCredits.personId, people.id))
    .where(and(inArray(crewCredits.mediaId, titles), inArray(crewCredits.job, [...jobs])));
}

// TMDB's department names, in the order a viewer looks for them: who made the
// title before who built it. A department not listed follows, by name.
const DEPARTMENT_ORDER = [
  "Directing",
  "Writing",
  "Creator",
  "Production",
  "Sound",
  "Camera",
  "Editing",
  "Art",
  "Costume & Make-Up",
  "Visual Effects",
  "Lighting",
  "Crew",
];

// The lead jobs of each department, which open it ahead of the assistants and
// coordinators TMDB lists alongside them.
const KEY_JOBS = [
  "Director",
  "Screenplay",
  "Writer",
  "Story",
  "Novel",
  "Original Story",
  "Characters",
  "Creator",
  "Producer",
  "Executive Producer",
  "Original Music Composer",
  "Music",
  "Director of Photography",
  "Editor",
  "Production Design",
  "Costume Design",
  "Visual Effects Supervisor",
  "Casting",
];

function orderIndex(list: readonly string[], value: string): number {
  const index = list.indexOf(value);
  return index === -1 ? list.length : index;
}

export function groupByDepartment<T extends { department: string }>(items: T[]): CrewGroup<T>[] {
  const byDepartment = new Map<string, T[]>();
  for (const item of items) {
    const list = byDepartment.get(item.department) ?? [];
    list.push(item);
    byDepartment.set(item.department, list);
  }
  return Array.from(byDepartment, ([department, members]) => ({ department, members })).sort(
    (a, b) =>
      orderIndex(DEPARTMENT_ORDER, a.department) - orderIndex(DEPARTMENT_ORDER, b.department) ||
      a.department.localeCompare(b.department),
  );
}

/** One entry per person: lead jobs first, then by episodes worked. A person
 * with several jobs in the department keeps one entry that names them all. */
export function rankCrew(members: CrewRow[]): CrewRow[] {
  const ranked = [...members].sort(
    (a, b) =>
      orderIndex(KEY_JOBS, a.job) - orderIndex(KEY_JOBS, b.job) ||
      (b.episodeCount ?? 0) - (a.episodeCount ?? 0),
  );
  const byPerson = new Map<string, CrewRow>();
  for (const row of ranked) {
    const seen = byPerson.get(row.personId);
    byPerson.set(row.personId, seen ? { ...seen, job: `${seen.job}, ${row.job}` } : row);
  }
  return [...byPerson.values()];
}

/** Keeps the first `limit` members of each department, and every member of
 * the `expanded` department. `total` is the department's full size. */
export function capDepartments<T>(
  groups: CrewGroup<T>[],
  limit: number,
  expanded: string | null,
): (CrewGroup<T> & { total: number })[] {
  return groups.map(({ department, members }) => ({
    department,
    total: members.length,
    members: department === expanded ? members : members.slice(0, limit),
  }));
}
