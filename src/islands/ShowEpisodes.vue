<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import type { Props as TitlePage } from "../../pages/media/[slug]/index.server";
import EpisodeList from "@/components/media/EpisodeList.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import { useHydrationPoll } from "@/composables/useHydrationPoll";
import { useTitleTracker } from "@/composables/useTitleTracker";
import type { EpisodeRecord, SeasonEpisodes, SeasonSummary } from "@/domain/catalog/episodes";
import type { TrackedMedia } from "@/shared/media-page";
import type { ShowViewDto } from "@/shared/tracking";

/** The episodes of a show. It shares its tracker with the header above. */
const props = defineProps<{
  media: TrackedMedia;
  /** Why the episodes could not be had, when they could not. */
  episodesError: string | null;
  show: TitlePage["show"];
  tracking: TitlePage["tracking"];
}>();

const seasons = ref<SeasonSummary[]>(props.show?.seasons ?? []);
// Episodes are public catalog data, so a loaded season stays loaded across
// show-view refreshes, which update only the watched marks and counts.
const seasonEpisodes = ref(new Map<number, EpisodeRecord[]>());
storeSeason(props.show?.openSeason ?? null);
const episodeHydrationError = ref(props.episodesError);
const watchedKeys = ref<string[]>(props.show?.watchedKeys ?? []);

const tracker = useTitleTracker({ media: props.media, tracking: props.tracking });
const { saving } = tracker;
tracker.onShowView(storeShowView);

function storeSeason(season: SeasonEpisodes | null) {
  if (!season) return;
  seasonEpisodes.value = new Map(seasonEpisodes.value).set(season.seasonNumber, season.episodes);
}

async function loadSeason(seasonNumber: number) {
  const query = `mediaId=${encodeURIComponent(props.media.id)}&season=${seasonNumber}`;
  const res = await fetch(`/api/media/episodes?${query}`);
  if (!res.ok) throw new Error("request failed");
  storeSeason({ seasonNumber, episodes: (await res.json()) as EpisodeRecord[] });
}

function storeShowView(view: ShowViewDto) {
  seasons.value = view.seasons;
  storeSeason(view.openSeason);
  watchedKeys.value = view.watchedKeys;
  episodeHydrationError.value = view.episodesError;
}

const { start: startHydrationPoll } = useHydrationPoll<ShowViewDto>({
  fetch: tracker.fetchShowView,
  isDone: (view) => view.hydrationState !== "stub",
  onData: tracker.applyShowView,
});

const showAwaitingEpisodes = computed(
  () => seasons.value.length === 0 && !episodeHydrationError.value,
);

onMounted(() => {
  if (showAwaitingEpisodes.value) startHydrationPoll();
});
</script>

<template>
  <section class="flex min-w-0 flex-col gap-4">
    <SectionTitle>episodes</SectionTitle>
    <EpisodeList
      :seasons="seasons"
      :episodes="seasonEpisodes"
      :load-season="loadSeason"
      :watched-keys="watchedKeys"
      :can-log="!tracker.isGuest"
      :saving="saving"
      @log="tracker.logEpisode"
      @unlog="tracker.unlogEpisode"
    />
  </section>
</template>
