import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";
import { mediaHead } from "@/shared/head";
import { loadMedia } from "@/services/media-hydration";
import { listCast } from "@/domain/catalog/credits";
import { loadTitleTracking } from "@/domain/tracking/title-view";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const user = getUser();
  const item = await loadMedia(c.req.param("slug") as string, { canIngest: user !== null });
  if (!item) return c.notFound();

  const [cast, tracking] = await Promise.all([
    listCast(item.id, item.mediaType),
    loadTitleTracking(user, item),
  ]);
  return { media: item, cast, tracking };
});

export const head = defineHead<Props>((c, props) => mediaHead(props.media, c.req.path, "cast"));
