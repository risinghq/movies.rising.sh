import { computed, ref } from "vue";
import { useToast } from "@/composables/useToast";
import { useTracking } from "@/composables/useTracking";
import { instantFor } from "@/domain/instant";
import type { TitleTracking } from "@/domain/tracking/title-view";
import type { MediaSummary } from "@/shared/catalog";
import type { LibraryStatus } from "@/shared/library-status";
import type { ShowProgressDto, ShowViewDto } from "@/shared/tracking";

type Options = {
  media: MediaSummary;
  /** Null for a guest, who has nothing to track. */
  tracking: TitleTracking;
  /** Runs when the server sends a show's episodes and marks again. */
  onShowView?: (view: ShowViewDto) => void;
};

/** Where the viewer is with one title, and every action that changes it. */
export function useTitleTracker({ media, tracking, onShowView }: Options) {
  const toast = useToast();
  const isShow = media.mediaType === "show";

  const showProgress = ref<ShowProgressDto | null>(tracking?.showProgress ?? null);
  const movieTally = ref({ plays: 0, lastWatchedOn: null, ...tracking?.movieTally });
  const episodeCount = ref(media.episodeCount);
  const refreshing = ref(false);

  const request = useTracking({
    mediaId: media.id,
    mediaType: media.mediaType,
    episodeTotal: episodeCount,
    ratingSystem: tracking?.ratingSystem ?? "score100",
    initialEntry: tracking?.entry
      ? {
          id: tracking.entry.id,
          filedStatus: tracking.entry.filedStatus,
          score100: tracking.entry.score100,
          watchedEpisodeCount:
            showProgress.value?.watchedEpisodeCount ?? (movieTally.value.plays > 0 ? 1 : 0),
          updatedAt: Date.now(),
        }
      : null,
  });

  async function fetchShowView(): Promise<ShowViewDto> {
    const res = await fetch(`/api/tracking/show-view?mediaId=${encodeURIComponent(media.id)}`);
    const payload = (await res.json()) as ShowViewDto & { error?: { kind?: string } };
    if (!res.ok) throw new Error(payload.error?.kind ?? "request failed");
    return payload;
  }

  function applyShowView(view: ShowViewDto) {
    episodeCount.value = view.episodeCount;
    showProgress.value = view.progress;
    onShowView?.(view);
  }

  // The server owns which episode is next and which marks a play resolves onto,
  // so every show play refreshes the view instead of guessing them here.
  async function refreshShowView() {
    refreshing.value = true;
    try {
      applyShowView(await fetchShowView());
    } catch {
      // The count already updated; the marks catch up on the next load.
    } finally {
      refreshing.value = false;
    }
  }

  async function log() {
    if (!(await request.logWatch())) return;
    if (isShow) {
      await refreshShowView();
      return;
    }
    // The server stamps the play with the account's time zone, not the browser's.
    const { watchedOn } = instantFor(Date.now(), tracking?.timeZone ?? null);
    movieTally.value = { plays: movieTally.value.plays + 1, lastWatchedOn: watchedOn };
  }

  async function logEpisode(seasonNumber: number, episodeNumber: number) {
    if (await request.logEpisode(seasonNumber, episodeNumber)) await refreshShowView();
  }

  async function unlogEpisode(seasonNumber: number, episodeNumber: number) {
    if (await request.unwatch(seasonNumber, episodeNumber)) await refreshShowView();
  }

  async function setStatus(status: LibraryStatus) {
    if (!(await request.setStatus(status))) return;
    // Completing a title fills its missing plays on the server.
    if (status !== "completed") return;
    if (isShow) await refreshShowView();
    else if (movieTally.value.plays === 0) movieTally.value = { plays: 1, lastWatchedOn: null };
  }

  async function remove() {
    if (!(await request.untrack())) return;
    movieTally.value = { plays: 0, lastWatchedOn: null };
    if (isShow) await refreshShowView();
    toast.info("removed from your library");
  }

  return {
    isGuest: tracking === null,
    isFavorited: tracking?.isFavorited ?? false,
    isShow,
    status: request.displayStatus,
    score: request.displayScore,
    scoreMax: request.scoreMax,
    watchedCount: request.watchedCount,
    movieTally,
    // The panel counts aired episodes: an announced episode cannot be watched yet.
    airedCount: computed(() => showProgress.value?.airedEpisodeCount ?? episodeCount.value),
    nextEpisode: computed(() => showProgress.value?.nextEpisode ?? null),
    canLogEpisode: computed(() => request.canLogEpisode.value && !showProgress.value?.complete),
    saving: request.saving,
    busy: computed(() => request.saving.value || refreshing.value),
    log,
    logEpisode,
    unlogEpisode,
    setStatus,
    rate: request.setScore,
    remove,
    fetchShowView,
    applyShowView,
  };
}

export type TitleTracker = ReturnType<typeof useTitleTracker>;
