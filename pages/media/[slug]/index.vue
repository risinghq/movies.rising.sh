<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { Link } from "@void/vue";
import type { Props } from "./index.server";
import { useHydrationPoll } from "@/composables/useHydrationPoll";
import { useTitleTracker } from "@/composables/useTitleTracker";
import CompanyLinks from "@/components/media/CompanyLinks.vue";
import EpisodeList from "@/components/media/EpisodeList.vue";
import MediaHeader from "@/components/media/MediaHeader.vue";
import FilmTalk from "@/components/voices/FilmTalk.vue";
import { airedText, episodeSummary, runtimeText } from "@/shared/format-media";
import { mediaStatusLabel } from "@/shared/media-status";
import type { EpisodeRecord, SeasonEpisodes, SeasonSummary } from "@/domain/catalog/episodes";
import type { ShowViewDto } from "@/shared/tracking";
import { companySlug, type CompanyKind } from "@/shared/company";
import { languageName } from "@/shared/locale";

const props = defineProps<Props>();

const isShow = props.media.mediaType === "show";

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
  () => isShow && seasons.value.length === 0 && !episodeHydrationError.value,
);

function companyLinks(kind: CompanyKind) {
  return props.companies
    .filter((c) => c.kind === kind)
    .map((c) => ({ name: c.name, href: `/company/${companySlug(c.kind, c.tmdbId)}` }));
}
const networks = computed(() => companyLinks("network"));
const studios = computed(() => companyLinks("company"));
const genresText = computed(() => props.genres.map((g) => g.name).join(" · "));
const language = computed(() =>
  props.media.originalLanguage ? languageName(props.media.originalLanguage) : null,
);
const seasonsText = computed(() =>
  isShow ? episodeSummary(seasonCount.value, episodeTotal.value) : null,
);
const runtime = computed(() => (isShow ? null : runtimeText(props.media.runtime)));
// "Released" says nothing the date does not already say.
const aired = computed(() => {
  const dates = airedText(props.media.releaseDate, props.media.lastAirDate, isShow);
  const status = props.media.status === "Released" ? null : mediaStatusLabel(props.media.status);
  return [dates, status?.toLowerCase()].filter(Boolean).join(" · ") || null;
});
const showOtherTitles = ref(false);

onMounted(() => {
  if (showAwaitingEpisodes.value) startHydrationPoll();
});
</script>

<template>
  <main class="flex-1">
    <MediaHeader :media="media" page="overview" :tracker="tracker" />

    <article class="container w-full flex flex-col gap-10 pt-6 pb-10 sm:(pt-8 pb-16)">
      <FilmTalk v-if="talk" :talk="talk" :film="media" />

      <section class="font-mono text-sm min-w-0">
        <h2 class="mb-3 text-[0.8125rem] font-medium text-fg-muted">details</h2>
        <dl
          class="grid grid-cols-[6.5rem_minmax(0,1fr)] sm:grid-cols-[7rem_minmax(0,1fr)] gap-x-3 sm:gap-x-4 gap-y-2.5 leading-normal"
        >
          <template v-for="credit in keyCredits" :key="credit.role">
            <dt class="text-fg-subtle">{{ credit.role }}</dt>
            <dd>
              <template v-for="(person, i) in credit.people" :key="person.slug">
                <template v-if="i > 0">, </template>
                <Link :href="`/person/${person.slug}`" class="detail-link">{{ person.name }}</Link>
              </template>
            </dd>
          </template>
          <template v-if="seasonsText">
            <dt class="text-fg-subtle">episodes</dt>
            <dd>{{ seasonsText }}</dd>
          </template>
          <template v-if="runtime">
            <dt class="text-fg-subtle">runtime</dt>
            <dd>{{ runtime }}</dd>
          </template>
          <template v-if="genresText">
            <dt class="text-fg-subtle">genres</dt>
            <dd>{{ genresText }}</dd>
          </template>
          <template v-if="networks.length">
            <dt class="text-fg-subtle">network</dt>
            <dd><CompanyLinks :companies="networks" /></dd>
          </template>
          <template v-if="studios.length">
            <dt class="text-fg-subtle">studios</dt>
            <dd><CompanyLinks :companies="studios" /></dd>
          </template>
          <template v-if="language">
            <dt class="text-fg-subtle">language</dt>
            <dd>{{ language }}</dd>
          </template>
          <template v-if="aired">
            <dt class="text-fg-subtle">{{ isShow ? "aired" : "released" }}</dt>
            <dd>{{ aired }}</dd>
          </template>
          <template v-if="media.certification">
            <dt class="text-fg-subtle">age rating</dt>
            <dd>{{ media.certification }}</dd>
          </template>
        </dl>

        <template v-if="altTitles.length">
          <button
            type="button"
            class="mt-3 sm:mt-3.5 flex min-h-9 sm:min-h-0 items-center gap-2 py-1 text-fg-muted transition-colors hover:text-fg focus-ring"
            :aria-expanded="showOtherTitles"
            @click="showOtherTitles = !showOtherTitles"
          >
            <span
              class="size-3.5"
              :class="showOtherTitles ? 'i-lucide:chevron-down' : 'i-lucide:chevron-right'"
              aria-hidden="true"
            />
            other titles
          </button>
          <dl
            v-if="showOtherTitles"
            class="mt-2 grid grid-cols-[6.5rem_minmax(0,1fr)] sm:grid-cols-[7rem_minmax(0,1fr)] gap-x-3 sm:gap-x-4 gap-y-1.5"
          >
            <template v-for="t in altTitles" :key="t.languageCode">
              <dt class="text-fg-subtle uppercase">{{ t.languageCode }}</dt>
              <dd class="text-fg-muted">{{ t.title }}</dd>
            </template>
          </dl>
        </template>
      </section>

      <section v-if="isShow" class="flex flex-col gap-3 min-w-0">
        <h2 class="font-mono text-[0.8125rem] font-medium text-fg-muted">episodes</h2>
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
    </article>
  </main>
</template>
