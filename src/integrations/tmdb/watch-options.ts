import * as v from "valibot";
import type { MediaType } from "@/domain/catalog/media";
import type { WatchOptions, WatchService } from "@/shared/watch-options";
import { tmdbFetch } from "./client";
import { NonEmptyStr, NullNum, NullStr, looseArray, parse } from "./parse";

// The data is JustWatch's. TMDB's terms want JustWatch named wherever it shows.
const Services = looseArray(
  v.object({
    provider_name: NonEmptyStr,
    logo_path: NullStr,
    display_priority: NullNum,
  }),
);

const CountryOptions = v.object({
  link: NonEmptyStr,
  flatrate: Services,
  free: Services,
  ads: Services,
  rent: Services,
  buy: Services,
});

const Providers = v.object({ results: v.record(v.string(), v.unknown()) });

type ServiceRow = v.InferOutput<typeof Services>[number];

/** Where a title can be watched in a country (ISO 3166-1), or null when nowhere. */
export async function fetchWatchOptions(
  media: { mediaType: MediaType; tmdbId: number },
  country: string,
): Promise<WatchOptions | null> {
  const kind = media.mediaType === "movie" ? "movie" : "tv";
  const raw = await tmdbFetch<unknown>(`/${kind}/${media.tmdbId}/watch/providers`);
  return parseWatchOptions(raw, country);
}

export function parseWatchOptions(raw: unknown, country: string): WatchOptions | null {
  const inCountry = parse(Providers, raw).results[country];
  if (!inCountry) return null;

  const { link, flatrate, free, ads, rent, buy } = parse(CountryOptions, inCountry);
  return {
    link,
    stream: servicesOf(flatrate),
    free: servicesOf([...free, ...ads]),
    rentOrBuy: servicesOf([...rent, ...buy]),
  };
}

/** The best known first, each once. */
function servicesOf(rows: ServiceRow[]): WatchService[] {
  const names = new Set(rows.map((row) => row.provider_name));
  // "Netflix Standard with Ads" beside "Netflix" says nothing new.
  const isPlanOfAnother = (name: string) =>
    [...names].some((other) => name.startsWith(`${other} `));

  const byName = new Map(
    rows
      .filter((row) => !isPlanOfAnother(row.provider_name))
      .sort((a, b) => (a.display_priority ?? 999) - (b.display_priority ?? 999))
      .map((row) => [row.provider_name, row.logo_path]),
  );
  return [...byName].map(([name, logoPath]) => ({ name, logoPath }));
}
