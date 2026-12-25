import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";
import { mediaHead } from "@/shared/head";
import { getMediaStats } from "@/domain/insights/title-stats";
import { getTimelineView } from "@/domain/tracking/media-timeline";
import { loadTitleTracking } from "@/domain/tracking/title-view";
import { listTalk } from "@/domain/voices/voices";
import { loadMedia } from "@/services/media-hydration";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const user = getUser();
  const item = await loadMedia(c.req.param("slug") as string, { canIngest: user !== null });
  if (!item) return c.notFound();

  const [talk, timeline, stats, tracking] = await Promise.all([
    listTalk(item.id),
    getTimelineView(item.id),
    getMediaStats(item.id, item.mediaType),
    loadTitleTracking(user, item),
  ]);
  return { media: item, talk, timeline, stats, tracking };
});

export const head = defineHead<Props>((c, props) => mediaHead(props.media, c.req.path, "talk"));
