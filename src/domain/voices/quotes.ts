import { and, asc, eq, inArray, type SQL } from "drizzle-orm";
import { db } from "void/db";
import { posts, quotes, voices } from "@schema";
import { selectByIds } from "@/db/kernel";
import { slugify } from "@/shared/slug";
import { tmdbImage } from "@/shared/tmdb-image";
import { voiceFileUrl, type Host, type QuoteLine } from "@/shared/voices";

/** A host as a page shows them. `face` is the image's URL, `href` their own page. */
export type Speaker = { name: string; face: string; href: string };
/** No speaker when it is unclear who talks. */
export type SpokenLine = Omit<QuoteLine, "host"> & { speaker: Speaker | null };
type Clip = { src: string; loudness: string };
/** No clip when the quote was written. */
type Quote = ReturnType<typeof toQuote>;
export type HeardQuote = Quote & { clip: Clip };

type QuoteRow = Awaited<ReturnType<typeof selectQuotes>>[number];
type HostedVoice = { slug: string; hosts: readonly Host[] };
/** A piece of a sentence, with a link when it names someone who has a page. */
export type TextPart = { text: string; href: string | null };

const personHref = (host: Host) => `/person/${slugify(host.name, host.personTmdbId)}`;

/** A face is a path on TMDB, which starts with a slash, or the name of our own file. */
function faceUrl(voiceSlug: string, face: string): string {
  return face.startsWith("/") ? tmdbImage(face, "w185") : voiceFileUrl(voiceSlug, "faces", face);
}

export function speakerOf(voice: HostedVoice, hostSlug: string | null): Speaker | null {
  const host = voice.hosts.find((candidate) => candidate.slug === hostSlug);
  if (!host) return null;
  return { name: host.name, face: faceUrl(voice.slug, host.face), href: personHref(host) };
}

export function hostsOf(
  voice: HostedVoice,
  hostSlugs: readonly string[] = voice.hosts.map((host) => host.slug),
): Speaker[] {
  return hostSlugs.flatMap((slug) => speakerOf(voice, slug) ?? []);
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Splits a text such as "Niko and guest Zach King" so that each host's name can be a link. */
export function linkHosts(text: string | null, hosts: readonly Host[]): TextPart[] {
  if (!text) return [];
  const hrefs = new Map(
    hosts.flatMap((host) =>
      [host.name, host.name.split(" ")[0]].map((name) => [name, personHref(host)] as const),
    ),
  );
  if (hrefs.size === 0) return [{ text, href: null }];

  // The longest name goes first, so a full name wins over the first name in it.
  // A first name before another surname is someone else: "guest Sam Neill".
  const names = [...hrefs.keys()].sort((a, b) => b.length - a.length).map(escapeRegExp);
  const hostName = new RegExp(`(?<!\\p{L})(${names.join("|")})(?!\\p{L}| \\p{Lu})`, "u");
  return text
    .split(hostName)
    .filter((part) => part !== "")
    .map((part) => ({ text: part, href: hrefs.get(part) ?? null }));
}

/** A short text that changes with the content. */
function fingerprint(content: string): string {
  let hash = 0;
  for (const character of content) {
    hash = (Math.imul(hash, 31) + character.charCodeAt(0)) >>> 0;
  }
  return hash.toString(36);
}

function clipOf({ quote, postSlug, voice }: QuoteRow): Clip | null {
  if (!quote.clip || !quote.loudness || !postSlug) return null;
  // A clip that is cut again keeps its file name, and a browser keeps the old
  // sound for a day. A new address keeps the sound and the words together.
  const file = `${quote.clip}.m4a?v=${fingerprint(quote.loudness)}`;
  return {
    src: voiceFileUrl(voice.slug, postSlug, file),
    loudness: quote.loudness,
  };
}

function toQuote(row: QuoteRow) {
  const { quote, voice } = row;
  return {
    id: `${quote.postId}:${quote.position}`,
    postId: quote.postId,
    mediaId: quote.mediaId,
    context: quote.context,
    startsAtSeconds: quote.startsAtSeconds,
    clip: clipOf(row),
    lines: quote.lines.map(({ host, ...line }): SpokenLine => ({
      ...line,
      speaker: speakerOf(voice, host),
    })),
  };
}

async function selectQuotes(where: SQL | undefined) {
  return db
    .select({
      quote: quotes,
      postSlug: posts.slug,
      voice: { slug: voices.slug, hosts: voices.hosts },
    })
    .from(quotes)
    .innerJoin(posts, eq(quotes.postId, posts.id))
    .innerJoin(voices, eq(posts.voiceSlug, voices.slug))
    .where(where)
    .orderBy(asc(quotes.postId), asc(quotes.position));
}

/** What was said in these posts, in the order it plays. */
export async function listPostQuotes(postIds: readonly string[]): Promise<Quote[]> {
  const rows = await selectByIds(postIds, (batch) => selectQuotes(inArray(quotes.postId, batch)));
  return rows.map(toQuote);
}

/** What was said about a title in these posts, in the order it plays. */
export async function listTitleQuotes(
  mediaId: string,
  postIds: readonly string[],
): Promise<Quote[]> {
  const rows = await selectByIds(postIds, (batch) =>
    selectQuotes(and(eq(quotes.mediaId, mediaId), inArray(quotes.postId, batch))),
  );
  return rows.map(toQuote);
}
