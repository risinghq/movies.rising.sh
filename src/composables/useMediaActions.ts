import { failureKind } from "@/composables/trackingError";
import type { MediaRef } from "@/shared/tracking";

type ActionResult = { ok: true; watchId?: string } | { ok: false; error: string };

async function send(
  method: "POST" | "DELETE",
  url: string,
  body: Record<string, unknown>,
): Promise<ActionResult> {
  try {
    const res = await fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = (await res.json().catch(() => ({}))) as {
      error?: { kind?: string } | string;
      watchId?: string;
    };
    if (!res.ok) {
      const kind = typeof payload.error === "string" ? payload.error : payload.error?.kind;
      return { ok: false, error: failureKind(res.status, kind) };
    }
    return { ok: true, watchId: payload.watchId };
  } catch (caught) {
    return { ok: false, error: caught instanceof Error ? caught.message : "failed" };
  }
}

export function logWatch(media: MediaRef): Promise<ActionResult> {
  return send("POST", "/api/tracking/watch", { media });
}

/** Takes back one play, so a title goes to where it was before it. */
export function undoWatch(media: MediaRef, watchId: string): Promise<ActionResult> {
  return send("DELETE", "/api/tracking/watch", { media, watchId });
}

export function addToPlan(media: MediaRef): Promise<ActionResult> {
  return send("POST", "/api/tracking/library", { media, status: "planned" });
}

export function removeFromLibrary(media: MediaRef): Promise<ActionResult> {
  return send("DELETE", "/api/tracking/library", { media });
}
