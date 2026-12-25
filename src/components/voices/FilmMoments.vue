<script setup lang="ts">
import type { Moment } from "@/read-models/film-talk";
import { postUrlAt, timestampText } from "@/shared/voices";

defineProps<{ moments: readonly Moment[] }>();
</script>

<template>
  <section class="moments">
    <h2 class="heading">watch them talk about it</h2>
    <ul>
      <li v-for="moment in moments" :key="moment.postId">
        <a :href="postUrlAt(moment.url, moment.startsAtSeconds)" class="moment focus-ring">
          <span class="post">
            <span class="title">{{ moment.postTitle }}</span>
            <span class="voice">{{ moment.voiceName }}</span>
          </span>
          <span class="start">
            <span class="sr-only">starts at </span>{{ timestampText(moment.startsAtSeconds) }}
          </span>
          <span class="i-lucide:external-link outside" aria-hidden="true" />
        </a>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.moments {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  max-width: 42rem;
  font-family: var(--font-mono, monospace);
}

.heading {
  color: var(--fg-muted);
  font-size: 0.8125rem;
  font-weight: 500;
}

li {
  border-top: 1px solid var(--border);
}

li:last-child {
  border-bottom: 1px solid var(--border);
}

.moment {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  padding-block: 0.75rem;
  color: var(--fg);
  transition: color 0.15s;
}

.outside {
  flex: none;
  color: var(--fg-muted);
  font-size: 0.875rem;
}

.post {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.125rem;
  min-width: 0;
}

.title {
  overflow: hidden;
  font-size: 0.875rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.voice,
.start {
  color: var(--fg-muted);
  font-size: 0.75rem;
}

.start {
  font-variant-numeric: tabular-nums;
}

@media (hover: hover) and (pointer: fine) {
  .moment:hover,
  .moment:hover .outside {
    color: var(--accent);
  }
}
</style>
