<script setup lang="ts">
import { computed } from "vue";
import Histogram from "./Histogram.vue";
import StoryGuess from "./StoryGuess.vue";
import StoryPoster from "./StoryPoster.vue";
import StoryRanking from "./StoryRanking.vue";
import { reactionTo, type StorySlide } from "./story";

// `pick` is null until the viewer answers a guess slide; -1 means they skipped it.
const props = defineProps<{ slide: StorySlide; tint: string; pick: number | null }>();
defineEmits<{ pick: [option: number] }>();

const teaser = computed(() => props.slide.guess !== undefined && props.pick === null);
const eyebrow = computed(() => reactionTo(props.slide.guess, props.pick) ?? props.slide.eyebrow);
</script>

<template>
  <StoryGuess
    v-if="slide.guess && teaser"
    :guess="slide.guess"
    :tint="tint"
    @pick="$emit('pick', $event)"
  />

  <div v-else class="flex w-full flex-col items-center gap-5 text-center text-white">
    <p
      class="story-rise text-xs font-mono uppercase tracking-widest"
      :style="{ color: tint, '--i': 0 }"
    >
      {{ eyebrow }}
    </p>

    <StoryPoster
      v-if="slide.visual?.kind === 'poster'"
      :href="slide.visual.href"
      :poster-path="slide.visual.posterPath"
      :title="slide.visual.title"
      :tint="tint"
    />

    <h2
      class="story-rise text-balance text-4xl font-mono font-bold leading-tight"
      :style="{ '--i': 2 }"
    >
      {{ slide.title }}
    </h2>
    <p
      v-if="slide.caption"
      class="story-rise max-w-xs text-base text-white/70"
      :style="{ '--i': 3 }"
    >
      {{ slide.caption }}
    </p>

    <a
      v-if="slide.soundtrackHref"
      :href="slide.soundtrackHref"
      target="_blank"
      rel="noopener"
      class="story-rise pointer-events-auto text-sm font-mono underline underline-offset-4"
      :style="{ '--i': 4, color: tint }"
    >
      find the soundtrack ↗
    </a>

    <Histogram
      v-if="slide.visual?.kind === 'histogram'"
      class="story-rise w-full"
      :style="{ '--i': 4 }"
      :buckets="slide.visual.buckets"
      :unit="slide.visual.unit"
      :peak="slide.visual.peak"
      :tint="tint"
      height-class="h-40"
    />
    <StoryRanking
      v-else-if="slide.visual?.kind === 'ranking'"
      :rows="slide.visual.rows"
      :image-shape="slide.visual.imageShape"
    />
  </div>
</template>
