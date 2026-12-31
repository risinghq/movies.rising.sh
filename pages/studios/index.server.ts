import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { loadStudioGroups } from "@/read-models/studios";
import { sharedRead } from "@/shared/edge-cache";
import { pageHead } from "@/shared/head";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async () => ({
  groups: await sharedRead("studios", loadStudioGroups),
}));

export const head = defineHead<Props>((c) =>
  pageHead({
    title: "studios with a hand of their own",
    canonicalPath: c.req.path,
    description: "How to know a Ghibli, a Trigger or a Hammer film, and where to start with each.",
  }),
);
