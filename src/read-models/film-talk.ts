import { listPostTitles, listTalk, type TalkingVoice } from "@/domain/voices/voices";
import { isHeard } from "@/shared/spoken-words";

type Mention = TalkingVoice["mentions"][number];

const OTHER_FILMS = 8;

/** The other films of a post, for a visitor who wants to go on from this one. */
async function otherFilms(postId: string, mediaId: string) {
  const titles = await listPostTitles([postId]);
  return titles
    .filter((title) => title.mediaId !== mediaId && title.slug)
    .slice(0, OTHER_FILMS)
    .map(({ slug, title, posterPath }) => ({ slug, title, posterPath }));
}

const hasAudio = (mention: Mention) => mention.quotes.some(isHeard);

async function featuredTalk(mention: Mention, mediaId: string) {
  return {
    quotes: mention.quotes.filter(isHeard),
    voice: mention.voice,
    post: { slug: mention.postSlug, title: mention.postTitle, url: mention.url },
    otherFilms: await otherFilms(mention.postId, mediaId),
  };
}

export type FeaturedTalk = Awaited<ReturnType<typeof featuredTalk>>;

/** The post to hear on a film's page: the most quoted one that has audio. */
export async function loadFilmTalk(mediaId: string): Promise<FeaturedTalk | null> {
  const talk = await listTalk(mediaId);
  const heard = talk.flatMap((voice) => voice.mentions).find(hasAudio);
  return heard ? featuredTalk(heard, mediaId) : null;
}
