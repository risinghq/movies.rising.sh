import { defineHandler } from "void";

// The tab's address before it was renamed to talk.
export const GET = defineHandler((c) => {
  const slug = encodeURIComponent(c.req.param("slug") as string);
  return c.redirect(`/media/${slug}/talk`, 301);
});
