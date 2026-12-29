import type { MediaSummary } from "./catalog";

const PATHS = { overview: "", cast: "/cast", crew: "/crew", talk: "/talk" };

export type MediaPage = keyof typeof PATHS;

export const MEDIA_PAGES = Object.keys(PATHS) as MediaPage[];

/** What tracking a title needs to know of it. */
export type TrackedMedia = Pick<MediaSummary, "id" | "mediaType" | "episodeCount">;

export const trackedMedia = ({ id, mediaType, episodeCount }: TrackedMedia): TrackedMedia => ({
  id,
  mediaType,
  episodeCount,
});

export const mediaPagePath = (slug: string, page: MediaPage) => `/media/${slug}${PATHS[page]}`;
