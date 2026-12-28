<script setup lang="ts">
import { computed } from "vue";
import Avatar from "@/components/identity/Avatar.vue";
import FilmStill from "@/components/media/FilmStill.vue";
import type { ProfileCardModel } from "@/domain/profile-card";
import { countText } from "@/shared/voices";

/** Who the page is about, on a still from a film they love. */
const props = defineProps<{
  card: ProfileCardModel;
  cover: { posterPath: string | null; backdropPath: string | null } | null;
}>();
defineSlots<{
  /** The favorites, which lie across the lower edge of the still. */
  default?: () => unknown;
  /** What only the owner can do. */
  controls?: () => unknown;
}>();

// UTC, so the server and every visitor's browser render the same month.
const monthFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const handle = computed(() => {
  const { username, joinedAt } = props.card.identity;
  return `@${username}, here since ${monthFormat.format(joinedAt)}`;
});
const facts = computed(() => {
  const { byFormat, watchDays } = props.card.stats;
  return [
    byFormat.movie.tracked && countText(byFormat.movie.tracked, "movie"),
    byFormat.show.tracked && countText(byFormat.show.tracked, "show"),
    watchDays && `watched on ${countText(watchDays, "day")}`,
    props.card.averageScore && `${props.card.averageScore} on average`,
  ].filter(Boolean);
});
</script>

<template>
  <header class="hero" :class="{ pictured: cover }" :data-ground="cover ? 'dark' : null">
    <div v-if="cover" class="screen" aria-hidden="true">
      <FilmStill :film="cover" sizes="100vw" loading="eager" />
    </div>

    <div class="container inner">
      <div class="who">
        <Avatar
          :emoji="card.identity.avatarEmoji"
          :color="card.identity.avatarColor"
          :name="card.identity.displayName"
          class="[--avatar-size:3.5rem]"
        />
        <h1 class="name">{{ card.identity.displayName }}</h1>
        <p class="handle">{{ handle }}</p>
        <ul v-if="facts.length" class="facts">
          <li v-for="fact in facts" :key="String(fact)">{{ fact }}</li>
        </ul>
        <slot name="controls" />
      </div>
      <slot />
    </div>
  </header>
</template>

<style scoped>
.hero {
  position: relative;
  isolation: isolate;
  color: var(--fg);
  font-family: var(--font-mono, monospace);
}

.screen {
  position: absolute;
  z-index: -1;
  inset: 0 0 var(--overlap, 0);
  overflow: hidden;
  background: var(--bg);
}

/* Dark where the words are, and clear where the film is. */
.screen::after {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(to top, var(--bg), oklch(from var(--bg) l c h / 0.6) 45%, transparent 90%),
    linear-gradient(to right, oklch(from var(--bg) l c h / 0.75), transparent 75%);
  content: "";
}

.inner {
  display: grid;
  gap: 1.75rem;
  padding-block-start: 1.5rem;
}

.pictured .inner {
  padding-block-start: 11rem;
}

.who {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-inline-size: 0;
}

.pictured .who {
  text-shadow: 0 1px 12px oklch(0 0 0 / 0.6);
}

.name {
  margin-block-start: 0.75rem;
  font-size: clamp(2rem, 9vw, 4rem);
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1.05;
  overflow-wrap: anywhere;
}

.handle {
  margin-block: 0.5rem 1rem;
  color: var(--fg-muted);
  font-size: 0.8125rem;
  overflow-wrap: anywhere;
}

.facts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.25rem;
  margin-block-end: 1rem;
  font-size: 0.875rem;
}

@media (width >= 64rem) {
  .hero {
    --overlap: 4rem;
  }

  .inner {
    grid-template-columns: minmax(0, 1fr) minmax(0, 36rem);
    align-items: end;
    gap: 3rem;
  }

  .pictured .inner {
    padding-block-start: 12rem;
  }

  .who {
    padding-block-end: calc(var(--overlap) + 1.5rem);
  }
}
</style>
