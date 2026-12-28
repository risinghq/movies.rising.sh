type Clip = { track: string; artist: string; link: string; src: string };
export type SoundtrackClip = Clip & { film: string };

async function fetchClip(film: string): Promise<Clip | null> {
  const response = await fetch(`/api/soundtrack?title=${encodeURIComponent(film)}`);
  return response.ok ? response.json() : null;
}

// A title with no official soundtrack caches as null, so the lookup runs once.
const lookups = new Map<string, Promise<SoundtrackClip | null>>();

function soundtrackFor(film: string): Promise<SoundtrackClip | null> {
  let lookup = lookups.get(film);
  if (!lookup) {
    lookup = fetchClip(film)
      .then((clip) => clip && { ...clip, film })
      .catch(() => null);
    lookups.set(film, lookup);
  }
  return lookup;
}

/** The soundtrack of the first of these films that has one. */
export async function firstSoundtrack(films: string[]): Promise<SoundtrackClip | null> {
  const clips = await Promise.all(films.map(soundtrackFor));
  return clips.find(Boolean) ?? null;
}
