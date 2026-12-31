import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { listUnnamedPosts } from "@/domain/voices/line-names";
import { adminUser } from "@/shared/admin";
import { pageHead } from "@/shared/head";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  if (!(await adminUser(c))) return c.notFound();
  return { posts: await listUnnamedPosts() };
});

export const head = defineHead<Props>(() => pageHead({ title: "who is talking", noindex: true }));
