import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";
import { mediaHead } from "@/shared/head";
import { getMediaStats } from "@/domain/insights/title-stats";
import { getTimelineView } from "@/domain/tracking/media-timeline";
import { listTalk } from "@/domain/voices/voices";
import { loadMedia } from "@/services/media-hydration";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const item = await loadMedia(c.req.param("slug") as string, { canIngest: getUser() !== null });
  if (!item) return c.notFound();

  const [talk, timeline, stats] = await Promise.all([
    listTalk(item.id),
    getTimelineView(item.id),
    getMediaStats(item.id, item.mediaType),
  ]);
  return { media: item, talk, timeline, stats };
});

export const head = defineHead<Props>((c, props) => mediaHead(props.media, c.req.path, "talk"));
