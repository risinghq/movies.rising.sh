import type { toast } from "@risinghq/ui/toast";

type Kind = "success" | "info" | "error";
type Options = Parameters<typeof toast.success>[1];

/** Toasts come in a chunk of their own: most visits never show one. */
async function openRegion() {
  const { toast, toastRegion } = await import("@risinghq/ui/toast");
  toastRegion({});

  // A screen reader follows only a region it has met empty.
  await new Promise((painted) => requestAnimationFrame(painted));
  return toast;
}

let region: ReturnType<typeof openRegion> | undefined;

export async function notify(kind: Kind, message: string, options?: Options) {
  region ??= openRegion();
  const toast = await region;
  toast[kind](message, options);
}
