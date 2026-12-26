<script setup lang="ts">
import { computed } from "vue";
import { Link } from "@void/vue";
import PosterCard from "@/components/media/PosterCard.vue";
import type { VoiceRow } from "@/read-models/voice-rows";
import { yearOf } from "@/shared/format-media";
import { countText } from "@/shared/voices";
import HostFaces from "./HostFaces.vue";
import PosterRow from "./PosterRow.vue";

const props = defineProps<{ voice: VoiceRow }>();

const href = computed(() => `/voices/${props.voice.slug}`);
const counts = computed(() => {
  const { kind, titleCount, postCount } = props.voice;
  const titles = countText(titleCount, "title");
  return kind === "show" ? `${titles} in ${countText(postCount, "episode")}` : titles;
});
</script>

<template>
  <PosterRow :label="`newest films on ${voice.name}`">
    <h3 class="font-mono text-base font-medium leading-snug">
      <Link :href="href" class="rounded text-fg transition-colors hover:text-accent focus-ring">
        {{ voice.name }}
      </Link>
    </h3>
    <p class="font-sans text-sm leading-relaxed text-fg-muted text-pretty">{{ voice.about }}</p>
    <HostFaces v-if="voice.hosts.length" :hosts="voice.hosts" class="mt-1" />
    <Link
      :href="href"
      class="inline-flex min-h-11 items-center rounded font-mono text-xs text-accent hover:underline underline-offset-3 focus-ring sm:min-h-6"
    >
      {{ counts }}
    </Link>

    <template #films>
      <li v-for="film in voice.films" :key="film.mediaId">
        <PosterCard
          :title="film.title"
          :year="yearOf(film.releaseDate)"
          :poster-path="film.posterPath"
          :slug="film.slug"
        />
      </li>
    </template>
  </PosterRow>
</template>
