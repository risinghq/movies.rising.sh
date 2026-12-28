import { defineHandler } from "void";
import { findSoundtrack } from "@/domain/soundtrack/deezer";

const MAX_TITLE = 120;

export const GET = defineHandler(async (c) => {
  const title = c.req.query("title")?.trim();
  if (!title || title.length > MAX_TITLE) return c.json({ error: "title required" }, 400);

  const clip = await findSoundtrack(title).catch(() => undefined);
  if (clip === undefined) return c.json({ error: "soundtracks are not available" }, 503);

  c.header("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
  if (!clip) return c.json({ error: "no soundtrack" }, 404);
  return c.json({
    track: clip.track,
    artist: clip.artist,
    link: clip.link,
    src: `/api/soundtrack/clip/${clip.trackId}`,
  });
});
