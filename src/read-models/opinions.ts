import { listPostQuotes } from "@/domain/voices/quotes";
import { listPostTitles, listQuotedPosts } from "@/domain/voices/voices";
import { isHeard } from "@/shared/spoken-words";

/** Takes one from each list, then a second from each, until all are taken. */
function dealt<Item>(lists: readonly Item[][]): Item[] {
  const rounds = Math.max(0, ...lists.map((list) => list.length));
  return Array.from({ length: rounds }, (_, round) =>
    lists.flatMap((list) => list.slice(round, round + 1)),
  ).flat();
}

/**
 * What was said about a few films, from as many of the newest quoted posts as
 * possible. The ones with audio come first.
 */
export async function loadOpinions({ voiceSlug, limit }: { voiceSlug?: string; limit: number }) {
  const sources = await listQuotedPosts({ voiceSlug, limit, offset: 0 });
  const postIds = sources.map(({ post }) => post.id);
  const [titles, quotes] = await Promise.all([listPostTitles(postIds), listPostQuotes(postIds)]);

  const opinionsByPost = sources.map(({ post, voice }) =>
    titles
      .filter((title) => title.postId === post.id)
      .flatMap(({ mediaId, title, slug, posterPath, releaseDate }) => {
        const quote = quotes.find((each) => each.postId === post.id && each.mediaId === mediaId);
        if (!quote) return [];
        return {
          quote,
          film: { title, slug, posterPath, releaseDate },
          post: { title: post.title, slug: post.slug, url: post.url },
          voice: { slug: voice.slug, name: voice.name, language: voice.language },
        };
      }),
  );
  const chosen = dealt(opinionsByPost).slice(0, limit);
  return chosen.toSorted((a, b) => Number(isHeard(b.quote)) - Number(isHeard(a.quote)));
}

export type Opinion = Awaited<ReturnType<typeof loadOpinions>>[number];
