import { listPostTitles, listTalk } from "@/domain/voices/voices";
import { isHeard } from "@/shared/spoken-words";

const OTHER_FILMS = 8;

/** The other films of a post, for a visitor who wants to go on from this one. */
async function otherFilms(postId: string, mediaId: string) {
  const titles = await listPostTitles([postId]);
  return titles
    .filter((title) => title.mediaId !== mediaId && title.slug)
    .slice(0, OTHER_FILMS)
    .map(({ slug, title, posterPath }) => ({ slug, title, posterPath }));
}

/**
 * Who talked about a film, and the post to hear on its page: the most quoted
 * one that has audio.
 */
export async function loadFilmTalk(mediaId: string) {
  const talk = await listTalk(mediaId);
  const voiceNames = talk.map((voice) => voice.name);

  const heard = talk
    .flatMap((voice) => voice.mentions)
    .find((mention) => mention.quotes.some(isHeard));
  if (!heard) return { voiceNames, featured: null };

  return {
    voiceNames,
    featured: {
      quotes: heard.quotes.filter(isHeard),
      voice: heard.voice,
      post: { slug: heard.postSlug, title: heard.postTitle, url: heard.url },
      otherFilms: await otherFilms(heard.postId, mediaId),
    },
  };
}

export type FeaturedTalk = NonNullable<Awaited<ReturnType<typeof loadFilmTalk>>["featured"]>;
