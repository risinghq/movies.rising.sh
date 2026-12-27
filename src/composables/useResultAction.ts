// @unocss-include: the action icons below are class names, and UnoCSS skips .ts files by default.
import { computed, ref } from "vue";
import { notify } from "@/composables/notify";
import { addToPlan, logWatch, removeFromLibrary } from "@/composables/useMediaActions";
import { reportTrackingError } from "@/composables/trackingError";
import { countFilmAdded } from "@/composables/usageCounts";
import type { MediaRef } from "@/shared/tracking";

const LOG = {
  label: "watched",
  done: "watched",
  success: "watch logged",
  icon: "i-lucide:eye",
  run: logWatch,
};

const ADD = {
  label: "add",
  done: "added",
  success: "added to your library",
  icon: "i-lucide:plus",
  run: addToPlan,
};

type ResultAction = typeof LOG;

export function useResultAction(args: {
  media: MediaRef;
  mediaType: "movie" | "show";
  tracked?: boolean;
  trackedLabel?: string;
}) {
  const state = ref<"idle" | "saving" | "done">(args.tracked ? "done" : "idle");
  const doneLabel = ref(args.tracked ? (args.trackedLabel ?? "in library") : "");

  /** The one action of a place with room for a single button. */
  const action = computed(() => (args.mediaType === "movie" ? LOG : ADD));

  async function undo() {
    const result = await removeFromLibrary(args.media);
    if (!result.ok) {
      reportTrackingError(result.error ?? "failed");
      return;
    }
    state.value = "idle";
    doneLabel.value = "";
    void notify("info", "removed from your library");
  }

  async function perform(chosen: ResultAction) {
    if (state.value !== "idle") return;
    state.value = "saving";
    const result = await chosen.run(args.media);
    if (result.ok) {
      state.value = "done";
      doneLabel.value = chosen.done;
      countFilmAdded();
      void notify("success", chosen.success, { action: { label: "undo", onAction: undo } });
      return;
    }
    state.value = "idle";
    reportTrackingError(result.error ?? "failed");
  }

  return {
    state,
    doneLabel,
    action,
    act: () => perform(action.value),
    add: () => perform(ADD),
    log: () => perform(LOG),
  };
}
