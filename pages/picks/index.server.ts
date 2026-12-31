import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { loadPickTiles } from "@/read-models/pick-tiles";
import { sharedRead } from "@/shared/edge-cache";
import { pageHead } from "@/shared/head";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async () => ({
  picks: await sharedRead("picks", () => loadPickTiles()),
}));

export const head = defineHead<Props>((c) =>
  pageHead({
    title: "their favorite films",
    canonicalPath: c.req.path,
    description: "Actors and directors choose a few films and say why.",
  }),
);
