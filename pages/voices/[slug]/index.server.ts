import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";
import { findVoice, type Voice } from "@/domain/voices/voices";
import { loadOpinions } from "@/read-models/opinions";
import { loadVoicePage } from "@/read-models/voice-page";
import { sharedRead } from "@/shared/edge-cache";
import { pageHead } from "@/shared/head";
import { tmdbImage } from "@/shared/tmdb-image";
import type { PostFilter } from "@/shared/voices";

const OPINIONS = 6;

export type Props = InferProps<typeof loader>;

function pageNumber(value: string | undefined) {
  const page = Number(value ?? 1);
  return Number.isInteger(page) && page > 0 ? page : null;
}

function postFilter(value: string | undefined): PostFilter {
  return value === "ready" || value === "quoted" ? value : "all";
}

/** Opens the first page of a show whose hosts we can hear. */
async function openingOpinions(voice: Voice) {
  if (voice.hosts.length === 0) return [];
  return sharedRead(`opinions/${voice.slug}`, () =>
    loadOpinions({ voiceSlug: voice.slug, limit: OPINIONS }),
  );
}

export const loader = defineHandler(async (c) => {
  const voice = await findVoice(c.req.param("slug") as string);
  const page = pageNumber(c.req.query("page"));
  if (!voice || !page) return c.notFound();

  const filter = postFilter(c.req.query("show"));
  const isOpening = filter === "all" && page === 1;
  const [view, opinions] = await Promise.all([
    loadVoicePage(voice, { userId: getUser()?.id ?? null, filter, page }),
    isOpening ? openingOpinions(voice) : [],
  ]);
  if (page > view.pageCount) return c.notFound();
  return {
    voice,
    page,
    opinions,
    ...view,
    made: isOpening ? view.made : [],
    guests: isOpening ? view.guests : [],
  };
});

export const head = defineHead<Props>((c, { voice }) =>
  pageHead({
    title: voice.name,
    canonicalPath: c.req.path,
    description: voice.about,
    image: voice.posterPaths[0] ? tmdbImage(voice.posterPaths[0], "w500") : null,
  }),
);
