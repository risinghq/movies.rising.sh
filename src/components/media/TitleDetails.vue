<script setup lang="ts">
import { computed } from "vue";
import type { Props as TitlePage } from "../../../pages/media/[slug]/index.server";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import { companySlug, type CompanyKind } from "@/shared/company";
import { dayText } from "@/shared/dates";
import { airedText, runtimeText } from "@/shared/format-media";
import { languageName } from "@/shared/locale";
import { mediaStatusLabel } from "@/shared/media-status";
import { episodeText } from "@/shared/tracking";
import CompanyLinks from "./CompanyLinks.vue";
import DetailRow from "./DetailRow.vue";

const props = defineProps<{
  media: TitlePage["media"];
  keyCredits: TitlePage["keyCredits"];
  genres: TitlePage["genres"];
  companies: TitlePage["companies"];
  altTitles: TitlePage["altTitles"];
  /** How many seasons and episodes a show has. */
  episodes: string | null;
  nextAiring: TitlePage["nextAiring"];
}>();

const isShow = computed(() => props.media.mediaType === "show");

function companyLinks(kind: CompanyKind) {
  return props.companies
    .filter((company) => company.kind === kind)
    .map(({ name, tmdbId }) => ({ name, href: `/company/${companySlug(kind, tmdbId)}` }));
}
const networks = computed(() => companyLinks("network"));
const studios = computed(() => companyLinks("company"));

// "Released" says nothing the date does not already say.
const aired = computed(() => {
  const { releaseDate, lastAirDate, status } = props.media;
  const dates = airedText(releaseDate, lastAirDate, isShow.value);
  const label = status === "Released" ? null : mediaStatusLabel(status);
  return [dates, label?.toLowerCase()].filter(Boolean).join(" · ") || null;
});

const texts = computed(() => {
  const { media, genres, episodes } = props;
  return {
    episodes,
    runtime: isShow.value ? null : runtimeText(media.runtime),
    genres: genres.map((genre) => genre.name).join(" · "),
    language: media.originalLanguage ? languageName(media.originalLanguage) : null,
  };
});
</script>

<template>
  <section class="title-details">
    <SectionTitle>details</SectionTitle>

    <dl class="rows">
      <DetailRow v-for="credit in keyCredits" :key="credit.role" :label="credit.role">
        <template v-for="(person, index) in credit.people" :key="person.slug">
          <template v-if="index > 0">, </template>
          <a :href="`/person/${person.slug}`" class="detail-link">{{ person.name }}</a>
        </template>
      </DetailRow>
      <DetailRow v-if="texts.episodes" label="episodes">{{ texts.episodes }}</DetailRow>
      <DetailRow v-if="nextAiring" label="next episode">
        {{ dayText(nextAiring.airDate) }} · {{ episodeText(nextAiring) }}
      </DetailRow>
      <DetailRow v-if="texts.runtime" label="runtime">{{ texts.runtime }}</DetailRow>
      <DetailRow v-if="texts.genres" label="genres">{{ texts.genres }}</DetailRow>
      <DetailRow v-if="networks.length" label="network">
        <CompanyLinks :companies="networks" />
      </DetailRow>
      <DetailRow v-if="studios.length" label="studios">
        <CompanyLinks :companies="studios" />
      </DetailRow>
      <DetailRow v-if="texts.language" label="language">{{ texts.language }}</DetailRow>
      <DetailRow v-if="aired" :label="isShow ? 'aired' : 'released'">{{ aired }}</DetailRow>
      <DetailRow v-if="media.certification" label="age rating">
        {{ media.certification }}
      </DetailRow>
    </dl>

    <details v-if="altTitles.length" class="group">
      <summary
        class="flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 rounded text-fg-muted transition-colors hover:text-fg focus-ring sm:min-h-6 [&::-webkit-details-marker]:hidden"
      >
        <span class="i-lucide:chevron-right size-3.5 group-open:rotate-90" aria-hidden="true" />
        other titles
      </summary>
      <dl class="rows pt-4">
        <DetailRow
          v-for="title in altTitles"
          :key="title.languageCode"
          :label="title.languageCode.toUpperCase()"
        >
          {{ title.title }}
        </DetailRow>
      </dl>
    </details>
  </section>
</template>

<style scoped>
.title-details {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-width: 0;
  font-family: var(--font-mono, monospace);
  font-size: 0.875rem;
  line-height: 1.5;
}

.rows > * {
  break-inside: avoid;
  padding-block-end: 0.625rem;
}

/* With the page to itself, the list fills it. */
@container (width >= 48rem) {
  .rows {
    columns: 2;
    column-gap: 4rem;
  }
}
</style>
