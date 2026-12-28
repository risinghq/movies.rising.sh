// A title's soundtrack clip comes from Deezer's public API, which needs no key
// and gives a 30-second preview per track. The preview URL is signed and
// expires, so it is resolved when a clip is served and never stored.
const API = "https://api.deezer.com";
const TIMEOUT_MS = 8000;

type DeezerAlbum = { id: number; title: string; link: string };
type SoundtrackClip = { trackId: number; track: string; artist: string; link: string };

const SOUNDTRACK_MARKER = /soundtrack|\bscore\b|\bost\b|music from/i;
// Search also returns fan tributes and "inspired by" compilations that carry
// the title in their name.
const NOT_OFFICIAL = /unofficial|inspired|tribute|karaoke|piano|lullaby|cover|8-bit/i;

function fold(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// An album belongs to a title when its name starts with the title as whole
// words and marks itself as a soundtrack. A search for "Glitch soundtrack"
// returns horror sound-effect packs that only contain the word.
export function pickSoundtrackAlbum(title: string, albums: DeezerAlbum[]): DeezerAlbum | null {
  const wanted = fold(title);
  if (!wanted) return null;
  return (
    albums.find((album) => {
      const name = fold(album.title);
      const startsWithTitle = name === wanted || name.startsWith(`${wanted} `);
      return (
        startsWithTitle && SOUNDTRACK_MARKER.test(album.title) && !NOT_OFFICIAL.test(album.title)
      );
    }) ?? null
  );
}

// Throws when Deezer does not answer, so an outage is never taken for "no soundtrack".
async function deezer<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(`${API}${path}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Deezer answered ${response.status}`);

  // Over its quota Deezer answers 200 with an error in the body.
  const body = (await response.json()) as T & { error?: { message: string } };
  if (body.error) throw new Error(`Deezer refused: ${body.error.message}`);
  return body;
}

type AlbumSearch = { data?: DeezerAlbum[] };
type AlbumTracks = {
  data?: { id: number; title: string; preview: string; artist: { name: string } }[];
};

export async function findSoundtrack(title: string): Promise<SoundtrackClip | null> {
  const found = await deezer<AlbumSearch>("/search/album", {
    q: `${title} soundtrack`,
    limit: "10",
  });
  const album = pickSoundtrackAlbum(title, found.data ?? []);
  if (!album) return null;
  const tracks = await deezer<AlbumTracks>(`/album/${album.id}/tracks`, { limit: "10" });
  const track = tracks.data?.find((item) => item.preview);
  if (!track) return null;
  return {
    trackId: track.id,
    track: track.title,
    artist: track.artist.name,
    link: album.link,
  };
}

// A fresh signed URL for the track's preview.
export async function previewUrl(trackId: number): Promise<string | null> {
  const track = await deezer<{ preview?: string }>(`/track/${trackId}`);
  return track.preview || null;
}
