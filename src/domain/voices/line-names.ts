import { and, asc, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "void/db";
import { lineNames, media, posts, quotes, voices } from "@schema";
import { runBatch } from "@/db/kernel";
import { clipSeconds } from "@/shared/spoken-words";
import type { QuoteLine } from "@/shared/voices";
import { clipOf } from "./quotes";

export type LineName = Omit<typeof lineNames.$inferSelect, "namedAt">;

export type UnnamedPost = Awaited<ReturnType<typeof listUnnamedPosts>>[number];

/** The posts with lines that nobody has put a name to, show by show, the newest first. */
export async function listUnnamedPosts() {
  const unnamed = sql<number>`sum((
    select count(*) from json_each(${quotes.lines}) as line
    where line.value ->> 'host' is null and line.value ->> 'unclear' is null
  ))`;
  return db
    .select({
      voice: { slug: voices.slug, name: voices.name },
      slug: sql<string>`${posts.slug}`,
      title: posts.title,
      unnamed,
    })
    .from(quotes)
    .innerJoin(posts, eq(quotes.postId, posts.id))
    .innerJoin(voices, eq(posts.voiceSlug, voices.slug))
    .where(and(isNotNull(quotes.clip), isNotNull(posts.slug)))
    .groupBy(posts.id)
    .having(sql`${unnamed} > 0`)
    .orderBy(asc(voices.name), asc(posts.position));
}

/** Each line, with the seconds of the clip between which it is heard. */
function timedLines(lines: readonly QuoteLine[], clipEnd: number) {
  return lines.map(({ host, unclear = false, text, starts }, index) => ({
    text,
    speaker: host,
    unclear,
    startsAt: starts[0] ?? 0,
    endsAt: lines[index + 1]?.starts[0] ?? clipEnd,
  }));
}

export type Passage = Awaited<ReturnType<typeof listPassages>>[number];

/** The clips of a post in the order they play, with who says each line. */
export async function listPassages(postId: string) {
  const rows = await db
    .select({
      quote: quotes,
      postSlug: posts.slug,
      voice: { slug: posts.voiceSlug },
      film: media.title,
    })
    .from(quotes)
    .innerJoin(posts, eq(quotes.postId, posts.id))
    .innerJoin(media, eq(quotes.mediaId, media.id))
    .where(eq(quotes.postId, postId))
    .orderBy(asc(quotes.position));

  return rows.flatMap((row) => {
    const { clip: name, lines } = row.quote;
    const clip = clipOf(row);
    if (!name || !clip) return [];
    return {
      clip: name,
      src: clip.src,
      film: row.film,
      lines: timedLines(lines, clipSeconds(clip.loudness)),
    };
  });
}

/** The quote that holds the line, or null when the line or the speaker is not there. */
async function findQuoteOf({ voiceSlug, postSlug, clip, line, text, speaker }: LineName) {
  const rows = await db
    .select({ quote: quotes, speakers: voices.speakers })
    .from(quotes)
    .innerJoin(posts, eq(quotes.postId, posts.id))
    .innerJoin(voices, eq(posts.voiceSlug, voices.slug))
    .where(and(eq(voices.slug, voiceSlug), eq(posts.slug, postSlug), eq(quotes.clip, clip)))
    .limit(1);
  const found = rows[0];
  if (found?.quote.lines[line]?.text !== text) return null;

  const isKnown = speaker === null || found.speakers.some(({ slug }) => slug === speaker);
  return isKnown ? found.quote : null;
}

/**
 * Says who talks in a line, on the site now and for its talk file later. Returns
 * false when the line has changed or its show has no such speaker.
 */
export async function nameLine(name: LineName, now: number): Promise<boolean> {
  const quote = await findQuoteOf(name);
  if (!quote) return false;

  // Only this line is written, so two names given at once are both kept.
  const host = `$[${name.line}].host`;
  const unclear = `$[${name.line}].unclear`;
  const lines =
    name.speaker === null
      ? sql`json_set(${quotes.lines}, ${host}, null, ${unclear}, json('true'))`
      : sql`json_remove(json_set(${quotes.lines}, ${host}, ${name.speaker}), ${unclear})`;

  const row = { ...name, namedAt: now };
  await runBatch([
    db
      .insert(lineNames)
      .values(row)
      .onConflictDoUpdate({
        target: [lineNames.voiceSlug, lineNames.postSlug, lineNames.clip, lineNames.line],
        set: row,
      }),
    db
      .update(quotes)
      .set({ lines })
      .where(and(eq(quotes.postId, quote.postId), eq(quotes.position, quote.position))),
  ]);
  return true;
}
