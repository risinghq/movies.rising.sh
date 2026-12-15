export type SoundtrackClip = { track: string; artist: string; link: string; src: string };

// A title with no official soundtrack caches as null, so the lookup runs once.
const lookups = new Map<string, Promise<SoundtrackClip | null>>();

export function soundtrackFor(title: string): Promise<SoundtrackClip | null> {
  let lookup = lookups.get(title);
  if (!lookup) {
    lookup = fetch(`/api/soundtrack?title=${encodeURIComponent(title)}`)
      .then((response) => (response.ok ? (response.json() as Promise<SoundtrackClip>) : null))
      .catch(() => null);
    lookups.set(title, lookup);
  }
  return lookup;
}
