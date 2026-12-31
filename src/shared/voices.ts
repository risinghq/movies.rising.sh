export const PICKS_PATH = "/picks";

export type VoiceKind = "show" | "person";

/** Someone who was on a show. `face` is a path on TMDB or the name of our own file. */
export type VoicePerson = { name: string; face: string | null; personTmdbId: number };
/** Someone who came to a show, with their work in a few words. */
export type VoiceGuest = VoicePerson & { knownFor: string };
/** Someone whom the quotes of a show name, by the slug they use. */
export type QuotedPerson = VoicePerson & { slug: string };

/** A piece of a sentence, with a link when it names someone who has a page. */
export type TextPart = { text: string; href: string | null };

/** What one person says in a quote. No host when the voice is unclear or is the author's. */
export type QuoteLine = {
  host: string | null;
  /** Someone listened and could not tell who talks. */
  unclear?: boolean;
  /** The part that is quoted. The other lines are what is said around it. */
  main: boolean;
  text: string;
  /** The second of the clip at which each word starts. Empty without a clip. */
  starts: number[];
};

/** Which of a voice's posts to list. `ready` needs a member: they have seen every title. */
export type PostFilter = "all" | "quoted" | "ready";

export function countText(count: number, noun: string) {
  return `${count.toLocaleString("en")} ${noun}${count === 1 ? "" : "s"}`;
}

/** Where the site serves a voice's clip or face. `folder` is a post's slug or "faces". */
export function voiceFileUrl(voiceSlug: string, folder: string, file: string) {
  return `/voice-files/${voiceSlug}/${folder}/${file}`;
}

/** A link into the post, at the second the film comes up when it is known. */
export function postUrlAt(url: string, startsAtSeconds: number | null) {
  if (startsAtSeconds === null) return url;
  const target = new URL(url);
  target.searchParams.set("t", `${startsAtSeconds}s`);
  return target.href;
}

/**
 * How long a post stays on each title: until the next one starts, or the post
 * ends. Null where a start or the post's length is unknown.
 */
export function secondsOnEach(
  starts: readonly (number | null)[],
  durationSeconds: number | null,
): (number | null)[] {
  if (durationSeconds === null) return starts.map(() => null);
  return starts.map((start) => {
    if (start === null) return null;
    const later = starts.flatMap((other) => (other !== null && other > start ? other : []));
    return Math.min(durationSeconds, ...later) - start;
  });
}

export function minutesText(seconds: number) {
  return `${Math.max(1, Math.round(seconds / 60))} min`;
}

export function timestampText(seconds: number) {
  const pad = (value: number) => String(value).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = pad(seconds % 60);
  return hours > 0 ? `${hours}:${pad(minutes)}:${rest}` : `${minutes}:${rest}`;
}
