import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { listPassages, listUnnamedPosts, type UnnamedPost } from "@/domain/voices/line-names";
import { castOf } from "@/domain/voices/people";
import { findPost, findVoice } from "@/domain/voices/voices";
import { adminUser } from "@/shared/admin";
import { pageHead } from "@/shared/head";

export type Props = InferProps<typeof loader>;

/** The post after this one in the list, or the first when this one is not in it. */
function postAfter(unnamed: readonly UnnamedPost[], voiceSlug: string, slug: string) {
  const place = unnamed.findIndex((post) => post.voice.slug === voiceSlug && post.slug === slug);
  const next = unnamed[place + 1];
  return next ? { title: next.title, href: `/admin/talk/${next.voice.slug}/${next.slug}` } : null;
}

export const loader = defineHandler(async (c) => {
  if (!(await adminUser(c))) return c.notFound();

  const { voice: voiceSlug, post: postSlug } = c.req.param();
  const [voice, post] = await Promise.all([findVoice(voiceSlug), findPost(voiceSlug, postSlug)]);
  if (!voice || !post) return c.notFound();

  const [passages, unnamed] = await Promise.all([listPassages(post.id), listUnnamedPosts()]);
  return {
    voice: { slug: voice.slug, name: voice.name, language: voice.language },
    post: { slug: postSlug, title: post.title },
    cast: castOf(voice),
    passages,
    next: postAfter(unnamed, voiceSlug, postSlug),
  };
});

export const head = defineHead<Props>((_, { post }) =>
  pageHead({ title: `who is talking · ${post.title}`, noindex: true }),
);
