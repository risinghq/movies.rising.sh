import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";
import { mediaHead } from "@/shared/head";
import { loadMedia } from "@/services/media-hydration";
import { listCast } from "@/domain/catalog/credits";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const item = await loadMedia(c.req.param("slug") as string, { canIngest: getUser() !== null });
  if (!item) return c.notFound();

  const cast = await listCast(item.id, item.mediaType);
  return { media: item, cast };
});

export const head = defineHead<Props>((c, props) => mediaHead(props.media, c.req.path, "cast"));
