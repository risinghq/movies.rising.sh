import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";
import { listSummaries } from "@/services/curated-lists";
import { pageHead } from "@/shared/head";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async () => {
  const user = getUser();
  return { lists: await listSummaries(user?.id ?? null), signedIn: Boolean(user) };
});

export const head = defineHead<Props>((c) =>
  pageHead({
    title: "lists",
    canonicalPath: c.req.path,
    description: "Short film lists recommended by people worth listening to.",
  }),
);
