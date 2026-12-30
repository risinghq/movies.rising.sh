import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { loadCraftTiles } from "@/read-models/crafts";
import { sharedRead } from "@/shared/edge-cache";
import { pageHead } from "@/shared/head";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async () => ({
  crafts: await sharedRead("crafts", () => loadCraftTiles()),
}));

export const head = defineHead<Props>((c) =>
  pageHead({
    title: "the people behind the picture",
    canonicalPath: c.req.path,
    description: "Stunt coordinators, effects supervisors, foley artists and the rest of the crew.",
  }),
);
