import { and, asc, eq, inArray, type SQL } from "drizzle-orm";
import { db } from "void/db";
import { posts, quotes, voices } from "@schema";
import { selectByIds } from "@/db/kernel";
import { slugify } from "@/shared/slug";
import { voiceFileUrl, type Host, type QuoteLine } from "@/shared/voices";

/** A host as a page shows them. `face` is the image's URL, `href` their own page. */
export type Speaker = { name: string; face: string; href: string };
/** No speaker when it is unclear who talks. */
export type SpokenLine = Omit<QuoteLine, "host"> & { speaker: Speaker | null };
export type Clip = { src: string; loudness: string };
/** No clip when the quote was written. */
export type Quote = ReturnType<typeof toQuote>;
export type HeardQuote = Quote & { clip: Clip };

type QuoteRow = Awaited<ReturnType<typeof selectQuotes>>[number];
type HostedVoice = { slug: string; hosts: readonly Host[] };

export function speakerOf(voice: HostedVoice, hostSlug: string | null): Speaker | null {
  const host = voice.hosts.find((candidate) => candidate.slug === hostSlug);
  if (!host) return null;
  return {
    name: host.name,
    face: voiceFileUrl(voice.slug, "faces", host.face),
    href: `/person/${slugify(host.name, host.personTmdbId)}`,
  };
}

function clipOf({ quote, postSlug, voice }: QuoteRow): Clip | null {
  if (!quote.clip || !quote.loudness || !postSlug) return null;
  return {
    src: voiceFileUrl(voice.slug, postSlug, `${quote.clip}.m4a`),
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
