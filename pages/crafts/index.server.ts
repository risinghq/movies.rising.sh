import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { loadCraftGroups } from "@/read-models/crafts";
import { sharedRead } from "@/shared/edge-cache";
import { pageHead } from "@/shared/head";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async () => ({
  groups: await sharedRead("crafts", loadCraftGroups),
}));

export const head = defineHead<Props>((c) =>
  pageHead({
    title: "the people behind the picture",
    canonicalPath: c.req.path,
    description: "Stunt performers, animators, foley artists and the rest of the crew.",
  }),
);
