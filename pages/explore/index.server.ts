import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { loadOpinions } from "@/read-models/opinions";
import { loadVoiceRows } from "@/read-models/voice-rows";
import { pageHead } from "@/shared/head";

const OPINIONS = 6;

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async () => {
  const [opinions, voices] = await Promise.all([
    loadOpinions({ limit: OPINIONS }),
    loadVoiceRows(),
  ]);
  return { opinions, voices };
});

export const head = defineHead<Props>((c) =>
  pageHead({
    title: "explore",
    canonicalPath: c.req.path,
    description: "Find your next film through the shows and people who talk about them.",
  }),
);
