import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { err, ok, type Result } from "@/result";
import { httpStatusFor, type TrackingError } from "@/domain/errors";
import { recordWatch, undoWatch, unwatchEpisode } from "@/domain/tracking/commands";
import { resolveMediaRef } from "@/services/media-catalog";
import type { EpisodeRef } from "@/shared/tracking";

type Body = {
  media?: unknown;
  seasonNumber?: unknown;
  episodeNumber?: unknown;
  watchedAt?: unknown;
  watchId?: unknown;
};

/** What a DELETE takes back: one play by its id, or every play of an episode. */
type Unwatch = { watchId: string } | { episode: EpisodeRef };

function parseUnwatch(body: Body): Result<Unwatch, TrackingError> {
  if (typeof body.watchId === "string") return ok({ watchId: body.watchId });
  const episode = parseEpisode(body);
  return episode.ok ? ok({ episode: episode.value }) : episode;
}

function parseEpisode(body: Body): Result<EpisodeRef, TrackingError> {
  if (typeof body.seasonNumber !== "number" || typeof body.episodeNumber !== "number") {
    return err({
      kind: "invalid_payload",
      field: "episode",
      reason: "seasonNumber and episodeNumber must both be numbers",
    });
  }
  return ok({ seasonNumber: body.seasonNumber, episodeNumber: body.episodeNumber });
}

// A watch without an episode logs a movie play or the next episode of a show.
function parseOptionalEpisode(body: Body): Result<EpisodeRef | undefined, TrackingError> {
  if (body.seasonNumber === undefined && body.episodeNumber === undefined) return ok(undefined);
  return parseEpisode(body);
}

export const POST = defineHandler(async (c) => {
  const user = requireAuth(c);
  const body = await c.req.json<Body>();

  const episode = parseOptionalEpisode(body);
  if (!episode.ok) return c.json({ error: episode.error }, httpStatusFor(episode.error));
  const resolved = await resolveMediaRef(body.media);
  if (!resolved.ok) return c.json({ error: resolved.error }, httpStatusFor(resolved.error));

  const watchedAt = typeof body.watchedAt === "number" ? body.watchedAt : undefined;

  const result = await recordWatch(user.id, resolved.value, episode.value, watchedAt);
  if (!result.ok) {
    return c.json({ error: result.error }, httpStatusFor(result.error));
  }

  // The watched count was derived during the write; return it so the client
  // updates its progress without re-deriving and the server skips a re-query.
  return c.json({
    ok: true,
    entry: result.value.entry,
    watchedEpisodeCount: result.value.watchedEpisodeCount,
    watchId: result.value.watchId,
  });
});

export const DELETE = defineHandler(async (c) => {
  const user = requireAuth(c);
  const body = await c.req.json<Body>();

  const target = parseUnwatch(body);
  if (!target.ok) return c.json({ error: target.error }, httpStatusFor(target.error));
  const resolved = await resolveMediaRef(body.media);
  if (!resolved.ok) return c.json({ error: resolved.error }, httpStatusFor(resolved.error));

  const result =
    "watchId" in target.value
      ? await undoWatch(user.id, resolved.value, target.value.watchId)
      : await unwatchEpisode(user.id, resolved.value, target.value.episode);
  if (!result.ok) return c.json({ error: result.error }, httpStatusFor(result.error));

  return c.json({
    ok: true,
    entry: result.value.entry,
    watchedEpisodeCount: result.value.watchedEpisodeCount,
  });
});
