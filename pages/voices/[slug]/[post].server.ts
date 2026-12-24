import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";
import { findPost, findVoice } from "@/domain/voices/voices";
import { loadPostPage } from "@/read-models/voice-page";
import { pageHead } from "@/shared/head";
import { tmdbImage } from "@/shared/tmdb-image";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const { slug, post: postSlug } = c.req.param();
  const [voice, post] = await Promise.all([findVoice(slug), findPost(slug, postSlug)]);
  if (!voice || !post) return c.notFound();

  return { voice, post, ...(await loadPostPage(voice, post, getUser()?.id ?? null)) };
});

export const head = defineHead<Props>((c, { voice, post, titles }) => {
  const poster = titles.find((title) => title.posterPath)?.posterPath;
  return pageHead({
    title: `${post.title} · ${voice.name}`,
    canonicalPath: c.req.path,
    description: `${voice.name} on ${titles.map((title) => title.title).join(", ")}.`,
    image: poster ? tmdbImage(poster, "w500") : null,
  });
});
