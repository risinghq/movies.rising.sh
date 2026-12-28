<script setup lang="ts">
import { computed } from "vue";
import Poster from "@/components/media/Poster.vue";
import type { ProfileCardModel } from "@/domain/profile-card";

/** The four favorites that stand for a person. The owner sees a place for each one missing. */
const props = defineProps<{ titles: ProfileCardModel["favorites"]["media"]; owner: boolean }>();

const PLACES = 4;

const missing = computed(() => (props.owner ? PLACES - props.titles.length : 0));
</script>

<template>
  <div v-if="titles.length || owner">
    <h2 class="sr-only">favorites</h2>
    <ul class="posters">
      <li v-for="{ mediaId, media } in titles" :key="mediaId">
        <a
          :href="`/media/${media.slug}`"
          class="poster focus-ring"
          :aria-label="media.title"
          :title="media.title"
        >
          <Poster :path="media.posterPath" :title="media.title" loading="eager" />
        </a>
      </li>
      <li v-for="place in missing" :key="place" class="place" aria-hidden="true">
        <span class="i-lucide:heart size-4" />
      </li>
    </ul>
    <p v-if="missing" class="hint">tap the heart on a film or a show, and it takes a place here.</p>
  </div>
</template>

<style scoped>
.posters {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.5rem;
}

.poster {
  display: block;
  border-radius: 0.5rem;
  box-shadow: 0 12px 32px oklch(0 0 0 / 0.45);
}

.place {
  display: grid;
  place-items: center;
  aspect-ratio: 2 / 3;
  border: 1px dashed var(--border-hover);
  border-radius: 0.5rem;
  color: var(--fg-subtle);
}

.hint {
  margin-block-start: 0.75rem;
  color: var(--fg-muted);
  font-size: 0.8125rem;
}

@media (width >= 40rem) {
  .posters {
    gap: 1rem;
  }
}
</style>
