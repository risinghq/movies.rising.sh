import { and, asc, count, eq, inArray } from "drizzle-orm";
import { db } from "void/db";
import { appearances, posts } from "@schema";
import { selectByIds } from "@/db/kernel";
import { slugify } from "@/shared/slug";
import { tmdbImage } from "@/shared/tmdb-image";
import { voiceFileUrl, type QuotedPerson, type VoicePerson } from "@/shared/voices";
import type { Post } from "./voices";

/** Someone a page shows. `face` is an image's URL, `href` their own page. */
export type Speaker = { name: string; face: string | null; href: string };

type HostedVoice = { slug: string; hosts: readonly VoicePerson[] };
type QuotedVoice = { slug: string; speakers: readonly QuotedPerson[] };
type PeopledVoice = HostedVoice & { guests: readonly VoicePerson[] };

/** A face is a path on TMDB, which starts with a slash, or the name of our own file. */
function faceUrl(voiceSlug: string, face: string): string {
  return face.startsWith("/") ? tmdbImage(face, "w185") : voiceFileUrl(voiceSlug, "faces", face);
}

function toSpeaker(voiceSlug: string, person: VoicePerson): Speaker {
  return {
    name: person.name,
    face: person.face && faceUrl(voiceSlug, person.face),
    href: `/person/${slugify(person.name, person.personTmdbId)}`,
  };
}

export function speakerOf(voice: QuotedVoice, slug: string | null): Speaker | null {
  const speaker = voice.speakers.find((candidate) => candidate.slug === slug);
  return speaker ? toSpeaker(voice.slug, speaker) : null;
}

export function hostsOf(voice: HostedVoice): Speaker[] {
  return voice.hosts.map((host) => toSpeaker(voice.slug, host));
}

export function guestsOf(voice: PeopledVoice): Speaker[] {
  const guests = voice.guests.map((guest) => toSpeaker(voice.slug, guest));
  return [...guests.filter((guest) => guest.face), ...guests.filter((guest) => !guest.face)];
}

/** Who was in each of these posts of a voice, by the post's id. */
export async function listPeople(voice: PeopledVoice, postIds: readonly string[]) {
  const known = new Map(
    [...voice.hosts, ...voice.guests].map((person) => [
      person.personTmdbId,
      toSpeaker(voice.slug, person),
    ]),
  );
  const rows = await selectByIds(postIds, (batch) =>
    db
      .select()
      .from(appearances)
      .where(inArray(appearances.postId, batch))
      .orderBy(asc(appearances.postId), asc(appearances.position)),
  );

  const byPost = new Map<string, Speaker[]>(postIds.map((id) => [id, []]));
  for (const { postId, personTmdbId } of rows) {
    const speaker = known.get(personTmdbId);
    if (speaker) byPost.get(postId)?.push(speaker);
  }
  return byPost;
}

/** The guests with a photo who came most often, to any of these voices. */
export async function listFrequentGuests(voices: readonly PeopledVoice[], limit: number) {
  // Someone who came to two shows is one guest.
  const guests = new Map(
    voices.flatMap((voice) =>
      voice.guests.map((guest) => [guest.personTmdbId, toSpeaker(voice.slug, guest)]),
    ),
  );
  const rows = await db
    .select({ personTmdbId: appearances.personTmdbId, episodeCount: count() })
    .from(appearances)
    .groupBy(appearances.personTmdbId);
  const episodeCounts = new Map(rows.map((row) => [row.personTmdbId, row.episodeCount]));

  return [...guests]
    .flatMap(([id, { name, face, href }]) =>
      face ? [{ name, face, href, episodeCount: episodeCounts.get(id) ?? 0 }] : [],
    )
    .toSorted((a, b) => b.episodeCount - a.episodeCount)
    .slice(0, limit);
}

export type FrequentGuest = Awaited<ReturnType<typeof listFrequentGuests>>[number];

/** The posts of a voice that someone was in, newest first. */
export async function listPostsWith(voiceSlug: string, personTmdbId: number): Promise<Post[]> {
  const rows = await db
    .select({ post: posts })
    .from(appearances)
    .innerJoin(posts, eq(appearances.postId, posts.id))
    .where(and(eq(appearances.personTmdbId, personTmdbId), eq(posts.voiceSlug, voiceSlug)))
    .orderBy(asc(posts.position));
  return rows.map(({ post }) => post);
}
