import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";
import { listTitles } from "@/services/curated-lists";
import { findCuratedList } from "@/shared/curated-lists";
import { pageHead } from "@/shared/head";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const list = findCuratedList(c.req.param("slug") as string);
  if (!list) return c.notFound();

  const user = getUser();
  const { name, description, source } = list;
  return {
    list: { name, description, source },
    titles: await listTitles(list, user?.id ?? null),
    signedIn: Boolean(user),
  };
});

export const head = defineHead<Props>((c, { list }) =>
  pageHead({ title: list.name, canonicalPath: c.req.path, description: list.description }),
);
