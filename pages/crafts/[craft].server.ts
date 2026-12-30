import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { loadCraftPage } from "@/read-models/crafts";
import { findCraft } from "@/shared/crafts";
import { sharedRead } from "@/shared/edge-cache";
import { pageHead } from "@/shared/head";
import { tmdbImage } from "@/shared/tmdb-image";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const craft = findCraft(c.req.param("craft") as string);
  if (!craft) return c.notFound();
  return sharedRead(`craft/${craft.slug}`, () => loadCraftPage(craft));
});

export const head = defineHead<Props>((c, { craft }) =>
  pageHead({
    title: craft.name,
    canonicalPath: c.req.path,
    description: craft.about,
    image: craft.film?.backdropPath ? tmdbImage(craft.film.backdropPath, "w1280") : null,
  }),
);
