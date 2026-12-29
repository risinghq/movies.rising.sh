import { computed, onMounted, onUnmounted, ref } from "vue";
import { notify } from "@/composables/notify";
import { useTracking } from "@/composables/useTracking";
import { instantFor } from "@/domain/instant";
import type { TitleTracking } from "@/domain/tracking/title-view";
import type { LibraryStatus } from "@/shared/library-status";
import type { TrackedMedia } from "@/shared/media-page";
import type { ShowProgressDto, ShowViewDto } from "@/shared/tracking";

type Options = {
  media: TrackedMedia;
  /** Null for a guest, who has nothing to track. */
  tracking: TitleTracking;
};

/** Where the viewer is with one title, and every action that changes it. */
function createTitleTracker({ media, tracking }: Options) {
  const isShow = media.mediaType === "show";

  const showProgress = ref<ShowProgressDto | null>(tracking?.showProgress ?? null);
  const movieTally = ref({ plays: 0, lastWatchedOn: null, ...tracking?.movieTally });
  const note = ref(tracking?.entry?.notes ?? null);
  const episodeCount = ref(media.episodeCount);
  const refreshing = ref(false);
  const showViewListeners = new Set<(view: ShowViewDto) => void>();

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
    for (const listener of showViewListeners) listener(view);
  }

  /** While the calling part is on, runs when the server sends the episodes and marks again. */
  function onShowView(listener: (view: ShowViewDto) => void) {
    onMounted(() => showViewListeners.add(listener));
    onUnmounted(() => showViewListeners.delete(listener));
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

  async function saveNote(text: string): Promise<boolean> {
    if (!(await request.setNote(text))) return false;
    note.value = text.trim() || null;
    return true;
  }

  async function remove() {
    if (!(await request.untrack())) return;
    note.value = null;
    movieTally.value = { plays: 0, lastWatchedOn: null };
    if (isShow) await refreshShowView();
    void notify("info", "removed from your library");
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
    note,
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
    saveNote,
    remove,
    fetchShowView,
    applyShowView,
    onShowView,
  };
}

export type TitleTracker = ReturnType<typeof createTitleTracker>;

const trackers = new Map<string, TitleTracker>();

/** The islands of a page share one tracker for a title, so each shows what another changes. */
export function useTitleTracker(options: Options): TitleTracker {
  // A Worker serves many viewers from one memory.
  if (import.meta.env.SSR) return createTitleTracker(options);

  const known = trackers.get(options.media.id);
  if (known) return known;

  const tracker = createTitleTracker(options);
  trackers.set(options.media.id, tracker);
  return tracker;
}
