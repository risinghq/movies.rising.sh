const PATHS = { overview: "", cast: "/cast", crew: "/crew", talk: "/talk" };

export type MediaPage = keyof typeof PATHS;

export const MEDIA_PAGES = Object.keys(PATHS) as MediaPage[];

export const mediaPagePath = (slug: string, page: MediaPage) => `/media/${slug}${PATHS[page]}`;
