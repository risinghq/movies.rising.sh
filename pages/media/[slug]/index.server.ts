import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { mediaHead } from "@/shared/head";
import { getUser } from "void/auth";
import { loadTitleView } from "@/domain/tracking/title-view";
import { loadMedia } from "@/services/media-hydration";
import { listKeyCredits } from "@/domain/catalog/credits";
import { nextAirings } from "@/domain/catalog/episodes";
import { listMediaCompanies, listMediaGenres, listMediaTitles } from "@/domain/catalog/metadata";
import { loadFilmSeries } from "@/read-models/film-series";
import { loadFilmTalk } from "@/read-models/film-talk";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const user = getUser();

  const item = await loadMedia(c.req.param("slug") as string, { canIngest: user !== null });
  if (!item) return c.notFound();

  // Everything below needs only the media row and the viewer, so nothing waits
  // for another.
  const [keyCredits, genres, companies, altTitles, talk, series, airings, { show, tracking }] =
    await Promise.all([
      listKeyCredits(item.id, item.mediaType),
      listMediaGenres(item.id),
      listMediaCompanies(item.id),
      listMediaTitles(item.id),
      loadFilmTalk(item.id),
      loadFilmSeries(item, user?.id ?? null),
      nextAirings(item.mediaType === "show" ? [item.id] : []),
      loadTitleView(user, item),
    ]);

  return {
    media: item,
    keyCredits,
    genres,
    companies,
    altTitles,
    talk,
    series,
    nextAiring: airings.get(item.id) ?? null,
    show,
    tracking,
  };
});

export const head = defineHead<Props>((c, props) => mediaHead(props.media, c.req.path));
