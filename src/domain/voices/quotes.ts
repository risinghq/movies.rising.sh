import { and, asc, eq, inArray, type SQL } from "drizzle-orm";
import { db } from "void/db";
import { posts, quotes, voices } from "@schema";
import { selectByIds } from "@/db/kernel";
import { voiceFileUrl, type Host, type QuoteLine } from "@/shared/voices";

/** A host as a page shows them. `face` is the image's URL. */
export type Speaker = { name: string; face: string };
/** No speaker when it is unclear who talks. */
export type SpokenLine = { speaker: Speaker | null; text: string };
export type Quote = ReturnType<typeof toQuote>;

type QuoteRow = Awaited<ReturnType<typeof selectQuotes>>[number];
type HostedVoice = { slug: string; hosts: readonly Host[] };

export function speakerOf(voice: HostedVoice, hostSlug: string | null): Speaker | null {
  const host = voice.hosts.find((candidate) => candidate.slug === hostSlug);
  return host ? { name: host.name, face: voiceFileUrl(voice.slug, "faces", host.face) } : null;
}

function toQuote({ quote, postSlug, voice }: QuoteRow) {
  const spoken = (line: QuoteLine): SpokenLine => ({
    speaker: speakerOf(voice, line.host),
    text: line.text,
  });
  return {
    id: `${quote.postId}:${quote.position}`,
    postId: quote.postId,
    mediaId: quote.mediaId,
    speaker: speakerOf(voice, quote.hostSlug),
    text: quote.text,
    context: quote.context,
    before: quote.before.map(spoken),
    after: quote.after.map(spoken),
    startsAtSeconds: quote.startsAtSeconds,
    audio: quote.clip && postSlug ? voiceFileUrl(voice.slug, postSlug, `${quote.clip}.m4a`) : null,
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

/** What was said in these posts, in the order it was said. */
export async function listPostQuotes(postIds: readonly string[]): Promise<Quote[]> {
  const rows = await selectByIds(postIds, (batch) => selectQuotes(inArray(quotes.postId, batch)));
  return rows.map(toQuote);
}

/** What was said about a title in these posts, in the order it was said. */
export async function listTitleQuotes(
  mediaId: string,
  postIds: readonly string[],
): Promise<Quote[]> {
  const rows = await selectByIds(postIds, (batch) =>
    selectQuotes(and(eq(quotes.mediaId, mediaId), inArray(quotes.postId, batch))),
  );
  return rows.map(toQuote);
}
