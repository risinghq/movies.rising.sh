import { listPostQuotes } from "@/domain/voices/quotes";
import { listPostTitles, listQuotedPosts } from "@/domain/voices/voices";
import { clipSeconds, isHeard } from "@/shared/spoken-words";

function heardSeconds(quotes: readonly { clip: { loudness: string } | null }[]): number {
  return quotes.reduce((sum, { clip }) => sum + (clip ? clipSeconds(clip.loudness) : 0), 0);
}

/** Takes one from each list, then a second from each, until all are taken. */
function dealt<Item>(lists: readonly Item[][]): Item[] {
  const rounds = Math.max(0, ...lists.map((list) => list.length));
  return Array.from({ length: rounds }, (_, round) =>
    lists.flatMap((list) => list.slice(round, round + 1)),
  ).flat();
}

/**
 * What was said about a few films, from as many of the newest quoted posts as
 * possible. A post gives the film with the most to hear before its others, and
 * the films with audio come first.
 */
export async function loadOpinions({ voiceSlug, limit }: { voiceSlug?: string; limit: number }) {
  const sources = await listQuotedPosts({ voiceSlug, limit, offset: 0 });
  const postIds = sources.map(({ post }) => post.id);
  const [titles, quotes] = await Promise.all([listPostTitles(postIds), listPostQuotes(postIds)]);

  const opinionsByPost = sources.map(({ post, voice }) =>
    titles
      .filter((title) => title.postId === post.id)
      .flatMap(({ mediaId, title, slug, posterPath, backdropPath, releaseDate }) => {
        const said = quotes.filter((each) => each.postId === post.id && each.mediaId === mediaId);
        if (!said.length) return [];
        return {
          id: said[0].id,
          quotes: said,
          film: { title, slug, posterPath, backdropPath, releaseDate },
          post: { title: post.title, slug: post.slug, url: post.url },
          voice: { slug: voice.slug, name: voice.name, language: voice.language },
        };
      })
      .toSorted((a, b) => heardSeconds(b.quotes) - heardSeconds(a.quotes)),
  );
  const chosen = dealt(opinionsByPost).slice(0, limit);
  return chosen.toSorted((a, b) => Number(b.quotes.some(isHeard)) - Number(a.quotes.some(isHeard)));
}

export type Opinion = Awaited<ReturnType<typeof loadOpinions>>[number];
