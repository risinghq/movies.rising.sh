import type { AuthUser } from "void/auth";
import type { MediaRecord } from "@/domain/catalog/media";
import { userRatingSystem } from "@/domain/user";
import { isMediaFavorited } from "./favorites";
import { findEntry } from "./library-entries";
import { buildShowView } from "./show-view";
import { watchTally, type WatchTally } from "./watch-events";

const NO_PLAYS: WatchTally = { plays: 0, lastWatchedOn: null };

async function loadViewer(user: AuthUser, item: MediaRecord) {
  const [entry, isFavorited, movieTally] = await Promise.all([
    findEntry(user.id, item.id),
    isMediaFavorited(user.id, item.id),
    item.mediaType === "movie" ? watchTally(user.id, item.id) : NO_PLAYS,
  ]);
  if (!entry.ok) throw new Error("failed to load library entry", { cause: entry.error });

  return {
    entry: entry.value,
    isFavorited,
    movieTally,
    ratingSystem: userRatingSystem(user),
    timeZone: user.timeZone ?? null,
  };
}

/** A show's episodes, which are public, and where the viewer is with the title. */
export async function loadTitleView(user: AuthUser | null, item: MediaRecord) {
  const [show, viewer] = await Promise.all([
    item.mediaType === "show" ? buildShowView(user?.id ?? null, item) : null,
    user ? loadViewer(user, item) : null,
  ]);
  return { show, tracking: viewer && { ...viewer, showProgress: show?.progress ?? null } };
}

/** What the header of a title's page needs to track it. Null for a guest. */
export type TitleTracking = Awaited<ReturnType<typeof loadTitleView>>["tracking"];

export async function loadTitleTracking(
  user: AuthUser | null,
  item: MediaRecord,
): Promise<TitleTracking> {
  if (!user) return null;
  const { tracking } = await loadTitleView(user, item);
  return tracking;
}
