import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";
import { findVoice } from "@/domain/voices/voices";
import { loadVoicePage } from "@/read-models/voice-page";
import { pageHead } from "@/shared/head";
import { tmdbImage } from "@/shared/tmdb-image";

export type Props = InferProps<typeof loader>;

function pageNumber(value: string | undefined) {
  const page = Number(value ?? 1);
  return Number.isInteger(page) && page > 0 ? page : null;
}

export const loader = defineHandler(async (c) => {
  const voice = await findVoice(c.req.param("slug") as string);
  const page = pageNumber(c.req.query("page"));
  if (!voice || !page) return c.notFound();

  const view = await loadVoicePage(voice, {
    userId: getUser()?.id ?? null,
    filter: c.req.query("show") === "ready" ? "ready" : "all",
    page,
  });
  if (page > view.pageCount) return c.notFound();
  return { voice, page, ...view };
});

export const head = defineHead<Props>((c, { voice }) =>
  pageHead({
    title: voice.name,
    canonicalPath: c.req.path,
    description: voice.about,
    image: voice.posterPaths[0] ? tmdbImage(voice.posterPaths[0], "w500") : null,
  }),
);
