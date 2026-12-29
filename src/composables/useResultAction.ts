// @unocss-include: the action icons below are class names, and UnoCSS skips .ts files by default.
import { computed, ref } from "vue";
import { notify } from "@/composables/notify";
import { addToPlan, logWatch, removeFromLibrary } from "@/composables/useMediaActions";
import { reportTrackingError } from "@/composables/trackingError";
import { countFilmAdded } from "@/composables/usageCounts";
import type { LibraryStatus } from "@/shared/library-status";
import type { MediaRef } from "@/shared/tracking";

type ResultAction = {
  label: string;
  /** What the title is once the action is done. */
  becomes: LibraryStatus;
  success: string;
  icon: string;
  run: typeof addToPlan;
};

const LOG: ResultAction = {
  label: "watched",
  becomes: "completed",
  success: "watch logged",
  icon: "i-lucide:eye",
  run: logWatch,
};

const ADD: ResultAction = {
  label: "add",
  becomes: "planned",
  success: "added to your library",
  icon: "i-lucide:plus",
  run: addToPlan,
};

export function useResultAction(args: {
  media: MediaRef;
  mediaType: "movie" | "show";
  status: LibraryStatus | null;
}) {
  const current = ref(args.status);
  const saving = ref(false);

  /** The one action of a place with room for a single button. */
  const action = computed(() => (args.mediaType === "movie" ? LOG : ADD));

  async function undo() {
    const result = await removeFromLibrary(args.media);
    if (!result.ok) {
      reportTrackingError(result.error);
      return;
    }
    current.value = null;
    void notify("info", "removed from your library");
  }

  async function perform(chosen: ResultAction) {
    if (saving.value || current.value) return;
    saving.value = true;
    const result = await chosen.run(args.media);
    saving.value = false;
    if (!result.ok) {
      reportTrackingError(result.error);
      return;
    }
    current.value = chosen.becomes;
    countFilmAdded();
    void notify("success", chosen.success, { action: { label: "undo", onAction: undo } });
  }

  return {
    /** What the title is to the member now; null outside the library. */
    current,
    saving,
    action,
    act: () => perform(action.value),
    add: () => perform(ADD),
    log: () => perform(LOG),
  };
}
