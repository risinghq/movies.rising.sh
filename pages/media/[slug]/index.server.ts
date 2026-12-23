import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { mediaHead } from "@/shared/head";
import { getUser } from "void/auth";
import { isMediaFavorited } from "@/domain/tracking/favorites";
import { findEntry } from "@/domain/tracking/library-entries";
import { watchTally, type WatchTally } from "@/domain/tracking/watch-events";
import type { ShowProgressDto } from "@/shared/tracking";
import { buildShowView } from "@/domain/tracking/show-view";
import type { SeasonEpisodes, SeasonSummary } from "@/domain/catalog/episodes";
import { userRatingSystem } from "@/domain/user";
import { loadMedia } from "@/services/media-hydration";
import { listKeyCredits } from "@/domain/catalog/credits";
import { listMediaCompanies, listMediaGenres, listMediaTitles } from "@/domain/catalog/metadata";
import { listTalkingVoiceNames } from "@/domain/voices/voices";

export type Props = InferProps<typeof loader>;

type MediaItem = NonNullable<Awaited<ReturnType<typeof loadMedia>>>;

// Episode picker data is public; watched marks are per-user.
async function loadShow(userId: string | null, item: MediaItem) {
  if (item.mediaType !== "show") {
    return {
      seasons: [] as SeasonSummary[],
      openSeason: null as SeasonEpisodes | null,
      watchedEpisodeKeys: [] as string[],
      progress: null as ShowProgressDto | null,
    };
  }
  const view = await buildShowView(userId, item);
  return {
    seasons: view.seasons,
    openSeason: view.openSeason,
    watchedEpisodeKeys: view.watchedKeys,
    progress: view.progress,
  };
}

const NO_PLAYS: WatchTally = { plays: 0, lastWatchedOn: null };

async function loadViewerState(userId: string | null, item: MediaItem) {
  if (!userId) return { libraryEntry: null, isFavorited: false, movieTally: NO_PLAYS };
  const [entry, isFavorited, movieTally] = await Promise.all([
    findEntry(userId, item.id),
    isMediaFavorited(userId, item.id),
    item.mediaType === "movie" ? watchTally(userId, item.id) : Promise.resolve(NO_PLAYS),
  ]);
  if (!entry.ok) throw new Error("failed to load library entry", { cause: entry.error });
  return { libraryEntry: entry.value, isFavorited, movieTally };
}

export const loader = defineHandler(async (c) => {
  const user = getUser();

  const item = await loadMedia(c.req.param("slug") as string, { canIngest: user !== null });
  if (!item) return c.notFound();

  // Every query below needs only the media row and the viewer, so they share one
  // round trip to D1.
  const [keyCredits, genres, companies, altTitles, voiceNames, show, viewer] = await Promise.all([
    listKeyCredits(item.id, item.mediaType),
    listMediaGenres(item.id),
    listMediaCompanies(item.id),
    listMediaTitles(item.id),
    listTalkingVoiceNames(item.id),
    loadShow(user?.id ?? null, item),
    loadViewerState(user?.id ?? null, item),
  ]);
  const { libraryEntry, isFavorited, movieTally } = viewer;
  const ratingSystem = userRatingSystem(user);

  return {
    media: item,
    keyCredits,
    genres,
    companies,
    altTitles,
    voiceNames,
    seasons: show.seasons,
    openSeason: show.openSeason,
    libraryEntry,
    showProgress: show.progress,
    movieTally,
    watchedEpisodeKeys: show.watchedEpisodeKeys,
    isFavorited,
    user: user ?? null,
    ratingSystem,
  };
});

export const head = defineHead<Props>((c, props) => mediaHead(props.media, c.req.path));
