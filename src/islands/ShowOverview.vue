<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import type { Props as TitlePage } from "../../pages/media/[slug]/index.server";
import { useHydrationPoll } from "@/composables/useHydrationPoll";
import { useTitleTracker } from "@/composables/useTitleTracker";
import EpisodeList from "@/components/media/EpisodeList.vue";
import MediaHeader from "@/components/media/MediaHeader.vue";
import TitleDetails from "@/components/media/TitleDetails.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import TrackerPanel from "@/components/media/TrackerPanel.vue";
import FilmTalk from "@/islands/FilmTalk.vue";
import { mediaPagePath } from "@/shared/media-page";
import { episodeSummary } from "@/shared/format-media";
import type { EpisodeRecord, SeasonEpisodes, SeasonSummary } from "@/domain/catalog/episodes";
import type { ShowViewDto } from "@/shared/tracking";

/**
 * The overview of a show. What the viewer tracks in the header changes the
 * episodes below, and the other way round, so it is one part.
 */
const props = defineProps<{
  media: TitlePage["media"];
  keyCredits: TitlePage["keyCredits"];
  genres: TitlePage["genres"];
  companies: TitlePage["companies"];
  altTitles: TitlePage["altTitles"];
  talk: TitlePage["talk"];
  show: TitlePage["show"];
  tracking: TitlePage["tracking"];
}>();

const seasons = ref<SeasonSummary[]>(props.show?.seasons ?? []);
// Episodes are public catalog data, so a loaded season stays loaded across
// show-view refreshes, which update only the watched marks and counts.
const seasonEpisodes = ref(new Map<number, EpisodeRecord[]>());
storeSeason(props.show?.openSeason ?? null);
const seasonCount = ref(props.media.seasonCount);
const episodeTotal = ref(props.media.episodeCount);
const episodeHydrationError = ref(props.media.episodesError);
const watchedKeys = ref<string[]>(props.show?.watchedKeys ?? []);

const tracker = useTitleTracker({
  media: props.media,
  tracking: props.tracking,
  onShowView: storeShowView,
});
const { saving } = tracker;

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
  seasonCount.value = view.seasonCount;
  episodeTotal.value = view.episodeCount;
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
const episodesText = computed(() => episodeSummary(seasonCount.value, episodeTotal.value));

onMounted(() => {
  if (showAwaitingEpisodes.value) startHydrationPoll();
});
</script>

<template>
    <MediaHeader :media="media" page="overview">
      <TrackerPanel
        :tracker="tracker"
        :media-id="media.id"
        :page-path="mediaPagePath(media.slug, 'overview')"
      />
    </MediaHeader>

    <div class="container flex flex-col gap-10 pt-6 sm:pt-8">
      <div class="grid gap-10" :class="{ 'lg:(grid-cols-2 gap-x-16)': talk }">
        <TitleDetails
          :media="media"
          :key-credits="keyCredits"
          :genres="genres"
          :companies="companies"
          :alt-titles="altTitles"
          :episodes="episodesText"
        />
        <FilmTalk v-if="talk" :talk="talk" :film="media" />
      </div>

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
    </div>
</template>
