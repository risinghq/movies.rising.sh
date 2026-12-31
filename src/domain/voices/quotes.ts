import { and, asc, eq, inArray, type SQL } from "drizzle-orm";
import { db } from "void/db";
import { posts, quotes, voices } from "@schema";
import { selectByIds } from "@/db/kernel";
import { voiceFileUrl, type QuoteLine } from "@/shared/voices";
import { speakerOf, type Speaker } from "./people";

/** No speaker when it is unclear who talks. */
export type SpokenLine = Omit<QuoteLine, "host" | "unclear"> & { speaker: Speaker | null };
type Clip = { src: string; loudness: string };
/** No clip when the quote was written. */
type Quote = ReturnType<typeof toQuote>;
export type HeardQuote = Quote & { clip: Clip };

type QuoteRow = Awaited<ReturnType<typeof selectQuotes>>[number];

/** A short text that changes with the content. */
function fingerprint(content: string): string {
  let hash = 0;
  for (const character of content) {
    hash = (Math.imul(hash, 31) + character.charCodeAt(0)) >>> 0;
  }
  return hash.toString(36);
}

type ClipRow = {
  quote: { clip: string | null; loudness: string | null };
  postSlug: string | null;
  voice: { slug: string };
};

export function clipOf({ quote, postSlug, voice }: ClipRow): Clip | null {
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
    lines: quote.lines.map(({ host, main, text, starts }): SpokenLine => ({
      main,
      text,
      starts,
      speaker: speakerOf(voice, host),
    })),
  };
}

async function selectQuotes(where: SQL | undefined) {
  return db
    .select({
      quote: quotes,
      postSlug: posts.slug,
      voice: { slug: voices.slug, speakers: voices.speakers },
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
