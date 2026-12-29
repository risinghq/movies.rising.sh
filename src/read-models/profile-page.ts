import { genresByMedia } from "@/domain/catalog/metadata";
import { buildMirror, type Mirror } from "@/domain/insights/mirror";
import { buildProfileActivity } from "@/domain/insights/profile";
import { wrappedYearsForUser } from "@/domain/insights/wrapped";
import { yearPosters } from "@/domain/insights/year-favorites";
import { buildProfileCard, type ProfileCardModel } from "@/domain/profile-card";
import type { RatingSystem } from "@/domain/rating";
import { buildRecapYears, type RecapYear } from "@/domain/recaps";
import { favoriteMediaForUser, favoritePeopleForUser } from "@/domain/tracking/favorites";
import { entriesWithProgress } from "@/domain/tracking/library-entries";
import { listWatchHistory } from "@/domain/tracking/watch-history";
import { getUserSettings, getUserTimeZone } from "@/domain/user";
import { findViewableProfile } from "./viewable-profile";

/** The latest year is written in digits cut from its posters. */
const YEAR_DIGITS = 4;

type Cover = { posterPath: string | null; backdropPath: string | null };

export type ProfilePageModel =
  | { kind: "not_found" }
  | {
      kind: "profile";
      viewer: { owner: boolean };
      isPrivate: boolean;
      card: ProfileCardModel;
      /** The picture behind the name. */
      cover: Cover | null;
      insights: Mirror | null;
      recapYears: (RecapYear & { posters: string[] })[];
    };

export async function profilePage(input: {
  username: string | undefined;
  viewerId: string | null;
  today?: Date;
}): Promise<ProfilePageModel> {
  const visible = await findViewableProfile(input.username, input.viewerId);
  if (!visible) return { kind: "not_found" };

  const { profile, owner } = visible;
  const today = input.today ?? new Date();

  const [
    viewerRatingSystem,
    history,
    entries,
    favoriteMedia,
    favoritePeople,
    activityYears,
    timeZone,
  ] = await Promise.all([
    viewerRatingSystemFor(input.viewerId),
    listWatchHistory(profile.id),
    entriesWithProgress(profile.id),
    favoriteMediaForUser(profile.id),
    favoritePeopleForUser(profile.id),
    wrappedYearsForUser(profile.id),
    getUserTimeZone(profile.id),
  ]);

  const library = entries.map((entry) => ({
    mediaType: entry.media.mediaType,
    score100: entry.score100,
  }));
  const finished = entries.flatMap((entry) =>
    entry.completedAt === null || entry.filedStatus !== "completed"
      ? []
      : [
          {
            id: entry.id,
            mediaId: entry.media.id,
            mediaType: entry.media.mediaType,
            title: entry.media.title,
            slug: entry.media.slug,
            posterPath: entry.media.posterPath,
            completedAt: entry.completedAt,
          },
        ],
  );
  const { stats, activity } = buildProfileActivity(library, history, today, finished, timeZone);
  const recapYears = buildRecapYears({ activityYears, profile, owner, today }).map((recap) => ({
    ...recap,
    posters: yearPosters(
      history.filter(({ watchedOn }) => watchedOn.startsWith(`${recap.year}-`)),
      YEAR_DIGITS,
    ),
  }));
  const insights = owner
    ? buildMirror(history, await genresForHistory(history), entries, today.getTime())
    : null;

  return {
    kind: "profile",
    viewer: { owner },
    isPrivate: profile.visibility !== "public",
    card: buildProfileCard({
      profile,
      viewerRatingSystem,
      stats,
      activity,
      favorites: { media: favoriteMedia, people: favoritePeople },
    }),
    cover: findCover(
      favoriteMedia.map(({ media }) => media),
      history,
    ),
    insights,
    recapYears,
  };
}

function findCover(favorites: Cover[], history: (Cover & { watchedAt: number })[]): Cover | null {
  const latest = history.toSorted((a, b) => b.watchedAt - a.watchedAt);
  const film = [...favorites, ...latest].find(({ backdropPath }) => backdropPath);

  return film ? { posterPath: film.posterPath, backdropPath: film.backdropPath } : null;
}

async function viewerRatingSystemFor(viewerId: string | null): Promise<RatingSystem> {
  if (!viewerId) return "score100";
  return (await getUserSettings(viewerId)).ratingSystem;
}

async function genresForHistory(history: { mediaId: string }[]): Promise<Map<string, string[]>> {
  const mediaIds = [...new Set(history.map((row) => row.mediaId))];
  return genresByMedia(mediaIds);
}
