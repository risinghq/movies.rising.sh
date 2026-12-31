import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { loadCraftTiles } from "@/read-models/crafts";
import { loadPickTiles } from "@/read-models/pick-tiles";
import { loadShowTiles } from "@/read-models/show-tiles";
import { loadStudioTiles } from "@/read-models/studios";
import { CRAFTS } from "@/shared/crafts";
import { sharedRead } from "@/shared/edge-cache";
import { pageHead } from "@/shared/head";
import { STUDIOS_TO_MEET } from "@/shared/studios";

const PICKS_SHOWN = 6;
const CRAFTS_SHOWN = 8;

export type Props = InferProps<typeof loader>;

async function loadExplore() {
  const [shows, picks, crafts, studios] = await Promise.all([
    loadShowTiles(),
    loadPickTiles(PICKS_SHOWN),
    loadCraftTiles(CRAFTS.slice(0, CRAFTS_SHOWN)),
    loadStudioTiles(STUDIOS_TO_MEET),
  ]);
  return { shows, picks, crafts, studios };
}

export const loader = defineHandler(() => sharedRead("explore", loadExplore));

export const head = defineHead<Props>((c) =>
  pageHead({
    title: "explore",
    canonicalPath: c.req.path,
    description: "Find your next film through the people who talk about films and who make them.",
  }),
);
