import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "void/db";
import { appearances, posts } from "@schema";
import { selectByIds } from "@/db/kernel";
import { slugify } from "@/shared/slug";
import { tmdbImage } from "@/shared/tmdb-image";
import {
  voiceFileUrl,
  type QuotedPerson,
  type VoiceGuest,
  type VoicePerson,
} from "@/shared/voices";
import type { Post } from "./voices";

/** Someone a page shows. `face` is an image's URL, `href` their own page. */
export type Speaker = { name: string; face: string | null; href: string };

/** Someone whom a quote can name, by the slug it uses. */
export type CastMember = Speaker & { slug: string };

export type Guest = Speaker & { knownFor: string };
export type FacedGuest = Guest & { face: string };

type HostedVoice = { slug: string; hosts: readonly VoicePerson[] };
type VisitedVoice = { slug: string; guests: readonly VoiceGuest[] };
type QuotedVoice = { slug: string; speakers: readonly QuotedPerson[] };
type PeopledVoice = HostedVoice & VisitedVoice;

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

/** Everyone whom a quote of this voice can name. */
export function castOf(voice: QuotedVoice): CastMember[] {
  return voice.speakers.map((person) => ({ slug: person.slug, ...toSpeaker(voice.slug, person) }));
}

export function hostsOf(voice: HostedVoice): Speaker[] {
  return voice.hosts.map((host) => toSpeaker(voice.slug, host));
}

/** The best known first. */
export function guestsOf(voice: VisitedVoice): Guest[] {
  return voice.guests.map((guest) => ({
    ...toSpeaker(voice.slug, guest),
    knownFor: guest.knownFor,
  }));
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

/**
 * The matching guests who have a photo, the best known first. Each voice orders
 * only its own, so a guest's place as a share of that whole list compares them.
 */
export function bestKnownGuests(
  voices: readonly VisitedVoice[],
  matches: (guest: VoiceGuest) => boolean,
): FacedGuest[] {
  const placed = voices.flatMap((voice) => {
    const guests = guestsOf(voice);
    return voice.guests.flatMap((guest, index) =>
      matches(guest) ? [{ guest: guests[index]!, place: index / guests.length }] : [],
    );
  });

  // Someone who came to two shows is one guest, at the better of their places.
  const guests = new Map<string, FacedGuest>();
  for (const { guest } of placed.toSorted((a, b) => a.place - b.place)) {
    const { face, href } = guest;
    if (face && !guests.has(href)) guests.set(href, { ...guest, face });
  }
  return [...guests.values()];
}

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
