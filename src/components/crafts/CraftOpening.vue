<script setup lang="ts">
import { computed } from "vue";
import FilmStill from "@/components/media/FilmStill.vue";
import PageTitle from "@/components/ui/PageTitle.vue";
import type { CraftTile } from "@/read-models/crafts";
import { creditLine } from "@/shared/credit-line";
import { mediaPagePath } from "@/shared/media-page";

/** What a craft is, over a film that shows it. */
const props = defineProps<{ craft: CraftTile }>();

const credit = computed(() => creditLine(props.craft.people));
</script>

<template>
  <header class="opening" data-ground="dark">
    <FilmStill v-if="craft.film" :film="craft.film" sizes="100vw" loading="eager" />
    <div class="shade">
      <div class="container words">
        <PageTitle>{{ craft.name }}</PageTitle>
        <p class="about">{{ craft.about }}</p>
        <p v-if="craft.film && credit" class="credit">
          here, {{ credit }} on
          <a :href="mediaPagePath(craft.film.slug, 'crew')" class="film focus-ring">{{
            craft.film.title
          }}</a>
        </p>
      </div>
    </div>
  </header>
</template>

<style scoped>
.opening {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  block-size: clamp(20rem, 62svh, 36rem);
  background: var(--bg);
  color: var(--fg);
}

.opening > * {
  grid-area: 1 / 1;
  min-block-size: 0;
}

.shade {
  z-index: 1;
  display: flex;
  align-items: flex-end;
  background: linear-gradient(
    to top,
    var(--bg),
    oklch(from var(--bg) l c h / 0.8) 40%,
    transparent 85%
  );
}

.words {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding-block: 1.5rem;
}

.about {
  max-inline-size: 36rem;
  font-size: 1.125rem;
  line-height: 1.5;
  text-wrap: pretty;
}

.credit {
  color: var(--fg-muted);
  font-family: var(--font-mono, monospace);
  font-size: 0.75rem;
}

.film {
  padding-block: 0.75rem;
  text-decoration: underline;
  text-underline-offset: 3px;
}

@media (width >= 40rem) {
  .words {
    padding-block: 2.5rem;
  }
}
</style>
