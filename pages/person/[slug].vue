<script setup lang="ts">
import { computed } from "vue";
import type { Props } from "./[slug].server";
import { filterFilmography, FIRST_BATCH, signatureGenres } from "@/domain/catalog/filmography";
import FavoriteButton from "@/islands/FavoriteButton.vue";
import Filmography from "@/islands/Filmography.vue";
import Poster from "@/components/media/Poster.vue";
import GuestEpisodes from "@/components/person/GuestEpisodes.vue";
import { Island } from "@/pages-runtime/Island";
import ButtonLink from "@/components/ui/ButtonLink.vue";
import ClippedText from "@/components/ui/ClippedText.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import PageTitle from "@/components/ui/PageTitle.vue";
import { craftPath } from "@/shared/crafts";
import { lifespanText } from "@/shared/lifespan";
import { countText } from "@/shared/voices";

const props = defineProps<Props>();

const lifespan = computed(() =>
  lifespanText(props.person.birthday, props.person.deathday, new Date()),
);

const meta = computed(() =>
  [lifespan.value, props.person.placeOfBirth].filter(Boolean).join(" · "),
);

const signature = computed(() => signatureGenres(props.sections));
const knownFor = computed(() =>
  [
    props.person.knownForDepartment?.toLowerCase(),
    signature.value.length ? `mostly ${signature.value.join(", ")}` : null,
  ]
    .filter(Boolean)
    .join(" · "),
);

const voiceText = computed(() => {
  if (!props.voice) return null;
  const { role, name, titleCount } = props.voice;
  return role === "author"
    ? `talks about ${countText(titleCount, "title")}`
    : `talks about films on ${name}`;
});

// Cards past the first batch arrive as the reader scrolls, so a list that is
// long and open from the start cannot wait for a touch.
const filmographyWake = computed(() => {
  const shown = filterFilmography(props.sections, props.filter);
  const isOpen = shown.length === 1 && shown[0].items.length > FIRST_BATCH;
  return isOpen ? "load" : "touch";
});
</script>

<template>
  <main class="flex-1">
    <header
      class="container grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 gap-y-4 pt-4 pb-2 sm:(grid-cols-[10rem_minmax(0,1fr)] grid-rows-[auto_auto_1fr] gap-x-8 gap-y-4 pt-8 pb-4) lg:grid-cols-[13rem_minmax(0,1fr)] motion-safe:animate-slide-up animate-fill-both"
    >
      <Poster
        :path="person.profilePath"
        :title="person.name"
        loading="eager"
        class="self-start sm:row-span-3"
      />

      <div class="flex items-start justify-between gap-3 min-w-0">
        <div class="flex flex-col gap-1.5 sm:gap-2 min-w-0">
          <PageTitle>{{ person.name }}</PageTitle>
          <p v-if="meta" class="font-mono text-sm text-fg-muted">
            {{ meta }}
          </p>
          <p v-if="knownFor" class="font-mono text-sm text-fg-subtle">
            {{ knownFor }}
          </p>
          <a v-if="voice" :href="`/voices/${voice.slug}`" class="accent-link self-start text-sm">
            {{ voiceText }}
          </a>
          <a v-if="craft" :href="craftPath(craft.slug)" class="accent-link self-start text-sm">
            among the {{ craft.name }} to know
          </a>
        </div>
        <Island
          :of="FavoriteButton"
          class="shrink-0 max-sm:(-mt-1.5 -mr-1.5 border-transparent)"
          :target="{ type: 'person', personId: person.id }"
          :initial="isFavorited"
          :logged-in="!!user"
        />
      </div>

      <ClippedText
        v-if="person.biography"
        class="col-span-2 sm:(col-span-1 col-start-2)"
        :text="person.biography"
      />
    </header>

    <div class="container flex flex-col gap-8 pt-4 pb-10 sm:pb-16">
      <GuestEpisodes v-if="voice?.episodes.length" :voice="voice" :episodes="voice.episodes" />

      <Island
        v-if="sections.length"
        :of="Filmography"
        :wake="filmographyWake"
        :sections="sections"
        :initial="filter"
      />
      <EmptyState v-else icon="i-lucide:clapperboard" title="no credits to show">
        if that looks wrong, try again in a moment.
        <template #actions>
          <ButtonLink href="/search">search the catalog</ButtonLink>
        </template>
      </EmptyState>
    </div>
  </main>
</template>
