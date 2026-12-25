export const USAGE_EVENTS = ["quote_played", "quote_finished", "film_added"] as const;
export type UsageEvent = (typeof USAGE_EVENTS)[number];

export const USAGE_PLACES = ["explore", "voice", "post", "film", "other"] as const;
export type UsagePlace = (typeof USAGE_PLACES)[number];

export type Usage = { event: UsageEvent; place: UsagePlace };

/** The kind of page at an address, so a count never holds which page it was. */
export function placeOf(pathname: string): UsagePlace {
  const [section, slug, post] = pathname.split("/").filter(Boolean);
  if (section === "explore") return "explore";
  if (section === "media" && slug) return "film";
  if (section === "voices" && slug) return post ? "post" : "voice";
  return "other";
}

export function parseUsage(body: unknown): Usage | null {
  if (typeof body !== "object" || body === null) return null;
  const { event, place } = body as Record<string, unknown>;

  const knownEvent = USAGE_EVENTS.find((known) => known === event);
  const knownPlace = USAGE_PLACES.find((known) => known === place);
  return knownEvent && knownPlace ? { event: knownEvent, place: knownPlace } : null;
}
