import { listPostTitles, listTalk, type TalkingVoice } from "@/domain/voices/voices";
import { isHeard } from "@/shared/spoken-words";

type Mention = TalkingVoice["mentions"][number];

const OTHER_FILMS = 8;
const MOMENTS = 3;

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

/** Where posts without audio here come to the film, to watch on their own site. */
function momentsOf(mentions: readonly Mention[]) {
  return mentions
    .flatMap((mention) => {
      const { startsAtSeconds, postId, postTitle, url, voice } = mention;
      if (startsAtSeconds === null || hasAudio(mention)) return [];
      return { postId, postTitle, url, voiceName: voice.name, startsAtSeconds };
    })
    .slice(0, MOMENTS);
}

/**
 * Who talked about a film, the post to hear on its page, which is the most
 * quoted one that has audio, and the moments to watch elsewhere.
 */
export async function loadFilmTalk(mediaId: string) {
  const talk = await listTalk(mediaId);
  const mentions = talk.flatMap((voice) => voice.mentions);
  const heard = mentions.find(hasAudio);

  return {
    voiceNames: talk.map((voice) => voice.name),
    featured: heard ? await featuredTalk(heard, mediaId) : null,
    moments: momentsOf(mentions),
  };
}

export type FeaturedTalk = Awaited<ReturnType<typeof featuredTalk>>;
export type Moment = ReturnType<typeof momentsOf>[number];
