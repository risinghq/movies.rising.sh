import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { listVoices } from "@/domain/voices/voices";
import { pageHead } from "@/shared/head";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async () => ({ voices: await listVoices() }));

export const head = defineHead<Props>((c) =>
  pageHead({
    title: "explore",
    canonicalPath: c.req.path,
    description: "Find your next film through the shows and people who talk about them.",
  }),
);
