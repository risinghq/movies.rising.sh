import { useToast } from "@/composables/useToast";
import { loginHref } from "@/shared/next-path";
import { trackingMessage } from "@/shared/tracking-messages";

/** The error kind of a failed tracking response. A 401 body is Void's plain
 * text "Unauthorized", so the status decides it, not the payload. */
export function failureKind(status: number, payloadKind: string | undefined): string {
  if (status === 401) return "unauthorized";
  return payloadKind ?? "failed";
}

/** Toast a tracking failure. A guest, or a session that ended, gets a way to
 * sign in and come back to this page. */
export function reportTrackingError(kind: string) {
  const signIn =
    kind === "unauthorized"
      ? {
          label: "sign in",
          run: () => window.location.assign(loginHref(location.pathname + location.search)),
        }
      : undefined;
  useToast().error(trackingMessage(kind), signIn);
}
