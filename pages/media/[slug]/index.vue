<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { Link } from "@void/vue";
import type { Props } from "./index.server";
import { useTracking } from "@/composables/useTracking";
import { useToast } from "@/composables/useToast";
import { useHydrationPoll } from "@/composables/useHydrationPoll";
import CompanyLinks from "@/components/media/CompanyLinks.vue";
import EpisodeList from "@/components/media/EpisodeList.vue";
import FavoriteButton from "@/components/FavoriteButton.vue";
import MediaHeader from "@/components/media/MediaHeader.vue";
import TrackingPanel from "@/components/media/TrackingPanel.vue";
import type { LibraryStatus } from "@/shared/library-status";
import { airedText, episodeSummary, runtimeText } from "@/shared/format-media";
import { mediaStatusLabel } from "@/shared/media-status";
import type { EpisodeRecord, SeasonEpisodes, SeasonSummary } from "@/domain/catalog/episodes";
import type { ShowProgressDto, ShowViewDto } from "@/shared/tracking";
import { companySlug, type CompanyKind } from "@/shared/company";
import { languageName } from "@/shared/locale";

const props = defineProps<Props>();
const toast = useToast();

const seasons = ref<SeasonSummary[]>(props.seasons);
// Episodes are public catalog data, so a loaded season stays loaded across
// show-view refreshes, which update only the watched marks and counts.
const seasonEpisodes = ref(new Map<number, EpisodeRecord[]>());
storeSeason(props.openSeason);
const seasonCount = ref(props.media.seasonCount);
const episodeTotal = ref(props.media.episodeCount);
const episodeHydrationError = ref(props.media.episodesError);

const watchedKeys = ref<string[]>([...props.watchedEpisodeKeys]);
const showProgress = ref<ShowProgressDto | null>(props.showProgress);
const movieTally = ref({ ...props.movieTally });
const canLogEpisodes = computed(() => !!props.user);
const isShow = props.media.mediaType === "show";

// The header reflects season/episode counts that can arrive after episode
// hydration, so feed it a media object with the live counts merged in.
const liveMedia = computed(() => ({
  ...props.media,
  seasonCount: seasonCount.value,
  episodeCount: episodeTotal.value,
}));

async function fetchShowView(): Promise<ShowViewDto> {
  const res = await fetch(`/api/tracking/show-view?mediaId=${encodeURIComponent(props.media.id)}`);
  const payload = (await res.json()) as ShowViewDto & { error?: { kind?: string } };
  if (!res.ok) throw new Error(payload.error?.kind ?? "request failed");
  return payload;
}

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

function applyShowView(view: ShowViewDto) {
  seasons.value = view.seasons;
  storeSeason(view.openSeason);
  seasonCount.value = view.seasonCount;
  episodeTotal.value = view.episodeCount;
  watchedKeys.value = view.watchedKeys;
  episodeHydrationError.value = view.episodesError;
  showProgress.value = view.progress;
}

const { start: startHydrationPoll } = useHydrationPoll<ShowViewDto>({
  fetch: fetchShowView,
  isDone: (view) => view.hydrationState !== "stub",
  onData: applyShowView,
});

const showAwaitingEpisodes = computed(
  () => isShow && seasons.value.length === 0 && !episodeHydrationError.value,
);

// The server owns which episode is next and which marks a play resolves onto,
// so every show play refreshes the view instead of guessing them here.
const refreshing = ref(false);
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

async function onLogEpisode(seasonNumber: number, episodeNumber: number) {
  if (await logEpisode(seasonNumber, episodeNumber)) await refreshShowView();
}

async function onUnlogEpisode(seasonNumber: number, episodeNumber: number) {
  if (await unwatch(seasonNumber, episodeNumber)) await refreshShowView();
}

async function onRemove() {
  if (!(await untrack())) return;
  watchedKeys.value = [];
  movieTally.value = { plays: 0, lastWatchedAt: null };
  if (isShow) await refreshShowView();
  toast.info("removed from your library");
}

async function onLog() {
  if (!(await logWatch())) return;
  if (isShow) {
    await refreshShowView();
    return;
  }
  movieTally.value = { plays: movieTally.value.plays + 1, lastWatchedAt: Date.now() };
}

async function onSetStatus(status: LibraryStatus) {
  if (!(await setStatus(status))) return;
  // Completing a title fills its missing plays on the server.
  if (status !== "completed") return;
  if (isShow) await refreshShowView();
  else if (movieTally.value.plays === 0) movieTally.value = { plays: 1, lastWatchedAt: null };
}

function onRate(value: number) {
  void setScore(value);
}

const {
  entry,
  saving,
  displayStatus,
  displayScore,
  scoreMax,
  watchedCount,
  canLogEpisode,
  setStatus,
  setScore,
  logWatch,
  logEpisode,
  unwatch,
  untrack,
} = useTracking({
  mediaId: props.media.id,
  mediaType: props.media.mediaType,
  episodeTotal,
  ratingSystem: props.ratingSystem,
  initialEntry: props.libraryEntry
    ? {
        id: props.libraryEntry.id,
        filedStatus: props.libraryEntry.filedStatus,
        score100: props.libraryEntry.score100,
        watchedEpisodeCount:
          props.showProgress?.watchedEpisodeCount ?? (props.movieTally.plays > 0 ? 1 : 0),
        updatedAt: Date.now(),
      }
    : null,
});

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

// The panel counts aired episodes: an announced episode cannot be watched yet.
const panelEpisodeTotal = computed(
  () => showProgress.value?.airedEpisodeCount ?? episodeTotal.value,
);
const panelCanLog = computed(() => canLogEpisode.value && !showProgress.value?.complete);

onMounted(() => {
  if (showAwaitingEpisodes.value) startHydrationPoll();
});
</script>

<template>
  <main class="flex-1">
    <MediaHeader :media="liveMedia" page="overview">
      <template #actions>
        <FavoriteButton
          :target="{ type: 'media', mediaId: media.id }"
          :initial="isFavorited"
          :logged-in="!!user"
        />
        <span
          v-if="entry"
          class="title-action"
          title="in your library"
          aria-label="in your library"
        >
          <span class="i-lucide:library size-[1.1em]" aria-hidden="true" />
          <span class="max-sm:sr-only">library</span>
        </span>
        <Link v-else-if="!user" href="/login" class="title-action" aria-label="sign in to track">
          <span class="i-lucide:plus size-[1.1em]" aria-hidden="true" />
          <span class="max-sm:sr-only">track</span>
        </Link>
      </template>
    </MediaHeader>

    <article
      class="container w-full grid gap-7 pt-4 pb-10 sm:(pt-6 pb-16) lg:(grid-cols-[minmax(0,1fr)_20rem] gap-x-16 gap-y-6 items-start)"
    >
      <!-- Setting status, rating, or watch progress registers the title in the library. -->
      <aside v-if="user" class="lg:(col-start-2 row-start-1)">
        <TrackingPanel
          :is-show="isShow"
          :status="displayStatus"
          :watched-count="watchedCount"
          :episode-total="panelEpisodeTotal"
          :next-episode="showProgress?.nextEpisode ?? null"
          :can-log-episode="panelCanLog"
          :movie-plays="movieTally.plays"
          :last-watched-at="movieTally.lastWatchedAt"
          :score="displayScore"
          :score-max="scoreMax"
          :busy="saving || refreshing"
          @log="onLog"
          @set-status="onSetStatus"
          @rate="onRate"
          @remove="onRemove"
        />
      </aside>

      <section
        class="font-mono text-sm min-w-0"
        :class="user ? 'lg:(col-start-1 row-start-1)' : 'lg:col-span-2'"
      >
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

      <section v-if="isShow" class="flex flex-col gap-3 min-w-0 lg:(col-span-2 mt-4)">
        <h2 class="font-mono text-[0.8125rem] font-medium text-fg-muted">episodes</h2>
        <EpisodeList
          :seasons="seasons"
          :episodes="seasonEpisodes"
          :load-season="loadSeason"
          :watched-keys="watchedKeys"
          :can-log="canLogEpisodes"
          :saving="saving"
          @log="onLogEpisode"
          @unlog="onUnlogEpisode"
        />
      </section>
    </article>
  </main>
</template>
