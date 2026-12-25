import { hostsOf } from "@/domain/voices/quotes";
import { listNewestTitles, listVoices, type Voice } from "@/domain/voices/voices";

const FILMS = 6;

async function toRow(voice: Voice) {
  const { slug, name, kind, about, titleCount, postCount } = voice;
  return {
    slug,
    name,
    kind,
    about,
    titleCount,
    postCount,
    hosts: hostsOf(voice),
    films: await listNewestTitles(slug, FILMS),
  };
}

export type VoiceRow = Awaited<ReturnType<typeof toRow>>;

/** Shows and people with who speaks and the films they came to last, the most titles first. */
export async function loadVoiceRows(limit?: number): Promise<VoiceRow[]> {
  const voices = await listVoices();
  return Promise.all(voices.slice(0, limit).map(toRow));
}
