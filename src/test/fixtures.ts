import { db } from "void/db";
import { libraryEntries, media, watchEvents } from "@schema";
import { userTable } from "@/db/auth-schema";
import { toMediaId, type MediaTier, type MediaType } from "@/domain/catalog/media";
import { mediaCreditsWrite } from "@/domain/catalog/credits";
import { mediaGenresWrite } from "@/domain/catalog/metadata";
import { personStubsWrite } from "@/domain/catalog/people";
import { insertChunks, runBatch } from "@/db/kernel";
import type { RatingSystem } from "@/domain/rating";
import type { LibraryStatus } from "@/shared/library-status";
import type { Visibility } from "@/shared/types/identity";

// Seeds rows straight into the test D1. Each helper fills only the columns a
// test reads and defaults the rest.

export async function addUser(input: {
  id: string;
  username?: string;
  ratingSystem?: RatingSystem;
  visibility?: Visibility;
  timeZone?: string;
}) {
  const now = new Date(0);
  await db.insert(userTable).values({
    id: input.id,
    name: input.username ?? input.id,
    email: `${input.id}@example.test`,
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
    username: input.username ?? null,
    ratingSystem: input.ratingSystem ?? null,
    visibility: input.visibility ?? "public",
    timeZone: input.timeZone ?? "UTC",
  });
}

type MediaInput = {
  mediaType?: MediaType;
  tmdbId: number;
  title?: string;
  tier?: MediaTier;
  popularity?: number;
  releaseDate?: string;
  voteCount?: number;
};

function mediaRow(input: MediaInput) {
  const mediaType = input.mediaType ?? "movie";
  const title = input.title ?? `Title ${input.tmdbId}`;
  return {
    id: toMediaId(mediaType, input.tmdbId),
    mediaType,
    tmdbId: input.tmdbId,
    slug: `${mediaType}-${input.tmdbId}`,
    title,
    tier: input.tier ?? "indexed",
    popularity: input.popularity ?? null,
    releaseDate: input.releaseDate ?? null,
    voteCount: input.voteCount ?? null,
    createdAt: 0,
    updatedAt: 0,
  };
}

export async function addMedia(input: MediaInput) {
  const row = mediaRow(input);
  await db.insert(media).values(row);
  return row.id;
}

/** Adds many titles in one trip, for a test about how many there are. */
export async function addManyMedia(inputs: MediaInput[]) {
  await runBatch(insertChunks(inputs.map(mediaRow), (part) => db.insert(media).values(part)));
}

export async function addEntry(input: {
  userId: string;
  mediaId: string;
  score100?: number;
  filedStatus?: LibraryStatus;
}) {
  await db.insert(libraryEntries).values({
    id: crypto.randomUUID(),
    userId: input.userId,
    mediaId: input.mediaId,
    filedStatus: input.filedStatus ?? "completed",
    score100: input.score100 ?? null,
    createdAt: 0,
    updatedAt: 0,
  });
}

/** Credits name each person once per role: `cast` in billing order, `crew` by job. */
export async function addDetails(input: {
  mediaId: string;
  genres?: string[];
  cast?: string[];
  crew?: Record<string, string>;
}) {
  const { mediaId, genres = [], cast = [], crew = {} } = input;
  const names = [...new Set([...cast, ...Object.values(crew)])];

  await runBatch(
    personStubsWrite(
      names.map((name) => ({
        tmdbId: numberOf(name),
        name,
        profilePath: null,
        gender: null,
        knownForDepartment: null,
        popularity: null,
      })),
    ),
  );
  await runBatch([
    ...mediaGenresWrite(
      mediaId,
      genres.map((name) => ({ tmdbId: numberOf(name), name })),
    ),
    ...(await mediaCreditsWrite(
      mediaId,
      cast.map((name, billingOrder) => ({
        creditId: `${mediaId}:cast:${name}`,
        personTmdbId: numberOf(name),
        character: null,
        billingOrder,
        episodeCount: null,
      })),
      Object.entries(crew).map(([job, name]) => ({
        creditId: `${mediaId}:${job}:${name}`,
        personTmdbId: numberOf(name),
        department: job,
        job,
        episodeCount: null,
      })),
    )),
  ]);
}

const numbers = new Map<string, number>();

/** The same name gets the same number in every title. */
function numberOf(name: string) {
  const number = numbers.get(name) ?? numbers.size + 1;
  numbers.set(name, number);
  return number;
}

// A dated movie play at noon UTC on `watchedOn` (YYYY-MM-DD).
export async function addWatch(input: { userId: string; mediaId: string; watchedOn: string }) {
  await db.insert(watchEvents).values({
    id: crypto.randomUUID(),
    userId: input.userId,
    mediaId: input.mediaId,
    mediaType: "movie",
    watchedAt: Date.parse(`${input.watchedOn}T12:00:00Z`),
    watchedOn: input.watchedOn,
    utcOffsetMinutes: 0,
    createdAt: 0,
  });
}
