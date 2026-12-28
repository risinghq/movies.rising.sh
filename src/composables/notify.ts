import type { toast } from "@risinghq/ui/vapor/overlay";

type Kind = "success" | "info" | "error";
type Options = Parameters<typeof toast.success>[1];

/** Toasts come in a chunk of their own: most visits never show one. The layout
 * asks for it once the page is idle, so it is there before a press needs it. */
export const loadToasts = () => import("@/components/ui/toasts");

export async function notify(kind: Kind, message: string, options?: Options) {
  const { toast } = await loadToasts();
  toast[kind](message, options);
}
