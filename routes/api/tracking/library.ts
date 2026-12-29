import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { err, ok, type Result } from "@/result";
import type { TrackingError } from "@/domain/errors";
import { httpStatusFor } from "@/domain/errors";
import { entriesWithProgress } from "@/domain/tracking/library-entries";
import { removeEntry, saveEntry } from "@/domain/tracking/commands";
import { parseMediaRef, resolveMediaId, resolveMediaRef } from "@/services/media-catalog";
import { NOTE_MAX_LENGTH, type MediaRef } from "@/shared/tracking";
import { parseLibraryStatus, type LibraryStatus } from "@/shared/library-status";

// A patch: status, score and note are independently optional, so the score control
// can post a score without resending the rest. All omitted is a
// no-op-shaped request the domain still treats as "ensure tracked".
type LibraryBody = {
  media: MediaRef;
  filedStatus?: LibraryStatus;
  score100?: number | null;
  notes?: string | null;
};

/** An empty note is no note. */
function parseNote(value: unknown): Result<string | null, TrackingError> {
  if (value === null) return ok(null);
  if (typeof value !== "string" || value.length > NOTE_MAX_LENGTH) {
    const reason = `must be null or text of at most ${NOTE_MAX_LENGTH} characters`;
    return err({ kind: "invalid_payload", field: "note", reason });
  }
  return ok(value.trim() || null);
}

function parseLibraryBody(body: Record<string, unknown>): Result<LibraryBody, TrackingError> {
  const ref = parseMediaRef(body.media);
  if (!ref.ok) return ref;

  const parsed: LibraryBody = { media: ref.value };

  if (body.status !== undefined) {
    const status = parseLibraryStatus(body.status);
    if (!status) {
      return err({ kind: "invalid_payload", field: "status", reason: "unknown status" });
    }
    parsed.filedStatus = status;
  }

  if (body.score100 !== undefined) {
    if (body.score100 !== null && typeof body.score100 !== "number") {
      return err({
        kind: "invalid_payload",
        field: "score100",
        reason: "must be a number or null",
      });
    }
    parsed.score100 = body.score100;
  }

  if (body.note !== undefined) {
    const note = parseNote(body.note);
    if (!note.ok) return note;
    parsed.notes = note.value;
  }
  return ok(parsed);
}

export const GET = defineHandler(async (c) => {
  const user = requireAuth(c);
  const entries = await entriesWithProgress(user.id);
  return { entries };
});

export const POST = defineHandler(async (c) => {
  const user = requireAuth(c);
  const body = await c.req.json<Record<string, unknown>>();

  const parsed = parseLibraryBody(body);
  if (!parsed.ok) {
    return c.json({ error: parsed.error }, httpStatusFor(parsed.error));
  }

  const { media, ...patch } = parsed.value;
  const resolved = await resolveMediaId(media);
  if (!resolved.ok) return c.json({ error: resolved.error }, httpStatusFor(resolved.error));

  const result = await saveEntry(user.id, resolved.value, patch);
  if (!result.ok) {
    return c.json({ error: result.error }, httpStatusFor(result.error));
  }
  const { entry, watchedEpisodeCount } = result.value;
  return c.json(
    watchedEpisodeCount === null ? { ok: true, entry } : { ok: true, entry, watchedEpisodeCount },
  );
});

export const DELETE = defineHandler(async (c) => {
  const user = requireAuth(c);
  const body = await c.req.json<Record<string, unknown>>();

  const resolved = await resolveMediaRef(body.media);
  if (!resolved.ok) return c.json({ error: resolved.error }, httpStatusFor(resolved.error));

  const result = await removeEntry(user.id, resolved.value);
  if (!result.ok) return c.json({ error: result.error }, httpStatusFor(result.error));
  return c.json({ ok: true });
});
