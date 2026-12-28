<script setup lang="ts">
import { computed } from "vue";
import { initials } from "@/components/profile/initials";
import type { WrappedPersonStat } from "@/domain/insights/wrapped";
import { tmdbImage } from "@/shared/tmdb-image";
import { plural } from "./format";

const props = defineProps<{
  person: WrappedPersonStat;
  /** The width of the portrait, as the `sizes` of an image. */
  sizes: string;
}>();

const portrait = computed(() => {
  const { profilePath } = props.person;
  if (!profilePath) return null;
  const [small, large] = [tmdbImage(profilePath, "w185"), tmdbImage(profilePath, "h632")];
  return { src: small, srcset: `${small} 185w, ${large} 421w` };
});

const work = computed(() => {
  const { titleCount, titles } = props.person;
  const [only] = titles;
  return titleCount === 1 && only ? only.title : plural(titleCount, "title");
});
const facts = computed(() => [props.person.subtitle, work.value].filter(Boolean).join(", "));
</script>

<template>
  <a :href="`/person/${person.slug}`" class="year-person focus-ring">
    <span class="frame">
      <img
        v-if="portrait"
        v-bind="portrait"
        :sizes="sizes"
        alt=""
        loading="lazy"
        decoding="async"
        class="portrait"
      />
      <span v-else class="initials" aria-hidden="true">{{ initials(person.name) }}</span>
    </span>
    <span class="name">{{ person.name }}</span>
    <span class="facts">{{ facts }}</span>
  </a>
</template>

<style scoped>
.year-person {
  display: flex;
  flex-direction: column;
  block-size: 100%;
  border-radius: 0.5rem;
  font-family: var(--font-mono, monospace);
}

.frame {
  position: relative;
  display: grid;
  flex: var(--portrait-grow, 0) 0 auto;
  place-items: center;
  overflow: hidden;
  aspect-ratio: 4 / 5;
  border-radius: 0.5rem;
  background: var(--bg-elevated);
}

.portrait {
  position: absolute;
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
  object-position: top;
}

.initials {
  color: var(--fg-muted);
  font-size: 1.5rem;
}

.name {
  margin-block-start: 0.625rem;
  font-size: max(0.875rem, 1em);
  line-height: 1.3;
  overflow-wrap: anywhere;
  transition: color 150ms ease-out;
}

.facts {
  margin-block-start: 0.125rem;
  color: var(--fg-muted);
  font-size: 0.75rem;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

@media (hover: hover) and (pointer: fine) {
  .year-person:hover .name {
    color: var(--accent);
  }
}
</style>
