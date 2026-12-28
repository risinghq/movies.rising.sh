import { hostsOf } from "@/domain/voices/people";
import { listNewestTitles, listPosts, type Voice } from "@/domain/voices/voices";

const FILMS = 6;

async function toTile(voice: Voice) {
  const { slug, name, kind, about, titleCount, postCount } = voice;
  const [films, latest] = await Promise.all([
    listNewestTitles(slug, FILMS),
    listPosts(slug, { limit: 1, offset: 0 }),
  ]);
  return {
    slug,
    name,
    kind,
    about,
    titleCount,
    postCount,
    hosts: hostsOf(voice),
    films,
    latest: latest[0]?.title,
  };
}

export type VoiceTile = Awaited<ReturnType<typeof toTile>>;

/** Shows and people with who speaks and what they came to last. */
export async function voiceTiles(voices: readonly Voice[]): Promise<VoiceTile[]> {
  return Promise.all(voices.map(toTile));
}
