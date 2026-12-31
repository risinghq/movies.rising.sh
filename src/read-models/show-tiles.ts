import { hostsOf } from "@/domain/voices/people";
import { listNewestTitles, listVoices, type Voice } from "@/domain/voices/voices";

const FILMS = 3;

async function toTile(show: Voice) {
  const { slug, name, about, titleCount, postCount } = show;
  const films = await listNewestTitles(slug, FILMS);
  return { slug, name, about, titleCount, postCount, hosts: hostsOf(show), films };
}

export type ShowTile = Awaited<ReturnType<typeof toTile>>;

/** Every show, with who speaks on it and the films it came to last. */
export async function loadShowTiles(): Promise<ShowTile[]> {
  const voices = await listVoices();
  return Promise.all(voices.filter((voice) => voice.kind === "show").map(toTile));
}
