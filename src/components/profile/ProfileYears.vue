<script setup lang="ts">
import { computed } from "vue";
import ButtonLink from "@/components/ui/ButtonLink.vue";
import YearInFilms from "@/components/wrapped/YearInFilms.vue";
import type { RecapYear } from "@/domain/recaps";

/** The years a person can look back on. The latest is the largest thing on the page. */
const props = defineProps<{
  username: string;
  years: readonly (RecapYear & { posters: string[] })[];
}>();

// A new year is open before anything was watched in it, and has nothing to tell yet.
const open = computed(() =>
  props.years.filter(({ access, posters }) => access === "open" && posters.length > 0),
);
const latest = computed(() => open.value[0]);
const earlier = computed(() => open.value.slice(1));
const locked = computed(() => props.years.find(({ access }) => access === "locked"));

const pathOf = (year: number) => `/u/${props.username}/${year}`;
</script>

<template>
  <section v-if="latest || locked" class="years">
    <h2 class="title">the year in films</h2>
    <template v-if="latest">
      <a :href="pathOf(latest.year)" class="latest focus-ring">
        <YearInFilms :year="latest.year" :posters="latest.posters" />
      </a>
      <div class="actions">
        <ButtonLink :href="`${pathOf(latest.year)}/story`" variant="primary">
          <span class="i-lucide:play size-3.5" aria-hidden="true" />
          play the story
        </ButtonLink>
        <ButtonLink :href="pathOf(latest.year)">see the numbers</ButtonLink>
        <nav v-if="earlier.length" class="earlier" aria-label="earlier years">
          <a v-for="{ year } in earlier" :key="year" :href="pathOf(year)" class="year quiet-link">
            {{ year }}
          </a>
        </nav>
      </div>
    </template>
    <p v-if="locked" class="locked">{{ locked.year }} opens on December 1.</p>
  </section>
</template>

<style scoped>
.years {
  display: grid;
  gap: 1.25rem;
  font-family: var(--font-mono, monospace);
  container-type: inline-size;
}

.title {
  font-size: 1.125rem;
  font-weight: 500;
}

.latest {
  display: flex;
  justify-self: start;
  margin-inline-start: -0.03em;
  border-radius: 0.5rem;
  font-size: min(41cqi, 28rem);
}

.actions,
.earlier {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

.actions {
  gap: 0.5rem;
}

/* The years stand on the edge of the page, and their press area reaches past it. */
.earlier {
  margin-inline: -0.625rem;
}

.year {
  display: inline-flex;
  align-items: center;
  min-block-size: 2.75rem;
  padding-inline: 0.625rem;
  border-radius: 0.25rem;
  font-size: 1rem;
}

.locked {
  color: var(--fg-subtle);
  font-size: 0.8125rem;
}

@container (width >= 40rem) {
  .title {
    font-size: 1.25rem;
  }

  .earlier {
    margin-inline-start: auto;
  }
}
</style>
