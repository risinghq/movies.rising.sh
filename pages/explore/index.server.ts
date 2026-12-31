import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { loadCraftTiles } from "@/read-models/crafts";
import { loadShowTiles } from "@/read-models/show-tiles";
import { CRAFTS } from "@/shared/crafts";
import { sharedRead } from "@/shared/edge-cache";
import { pageHead } from "@/shared/head";

const CRAFTS_SHOWN = 8;

export type Props = InferProps<typeof loader>;

async function loadExplore() {
  const [shows, crafts] = await Promise.all([
    loadShowTiles(),
    loadCraftTiles(CRAFTS.slice(0, CRAFTS_SHOWN)),
  ]);
  return { shows, crafts };
}

export const loader = defineHandler(() => sharedRead("explore", loadExplore));

export const head = defineHead<Props>((c) =>
  pageHead({
    title: "explore",
    canonicalPath: c.req.path,
    description: "Find your next film through the people who talk about films and who make them.",
  }),
);
