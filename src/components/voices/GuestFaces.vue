<script setup lang="ts">
import type { FrequentGuest } from "@/domain/voices/people";
import { countText } from "@/shared/voices";

defineProps<{ guests: readonly FrequentGuest[] }>();
</script>

<template>
  <ul class="guests">
    <li v-for="guest in guests" :key="guest.href">
      <a :href="guest.href" class="guest focus-ring">
        <img :src="guest.face" alt="" loading="lazy" class="face" />
        <span class="name">{{ guest.name }}</span>
        <span class="count">{{ countText(guest.episodeCount, "episode") }}</span>
      </a>
    </li>
  </ul>
</template>

<style scoped>
/* On a phone the people scroll sideways, and the cut one shows that there are more. */
.guests {
  display: grid;
  grid-auto-columns: 7rem;
  grid-auto-flow: column;
  gap: 0.75rem;
  overflow-x: auto;
  scrollbar-width: none;
}

.guest {
  display: flex;
  flex-direction: column;
  border-radius: 0.5rem;
  font-family: var(--font-mono, monospace);
}

.face {
  inline-size: 100%;
  aspect-ratio: 4 / 5;
  border-radius: 0.5rem;
  background: var(--bg-elevated);
  object-fit: cover;
  object-position: top;
}

.name {
  overflow: hidden;
  margin-block-start: 0.5rem;
  font-size: 0.8125rem;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 150ms ease-out;
}

.count {
  color: var(--fg-subtle);
  font-size: 0.75rem;
}

@media (hover: hover) and (pointer: fine) {
  .guest:hover .name {
    color: var(--accent);
  }
}

@media (width >= 64rem) {
  .guests {
    grid-auto-flow: row;
    grid-template-columns: repeat(8, minmax(0, 1fr));
    gap: 1rem;
  }
}
</style>
