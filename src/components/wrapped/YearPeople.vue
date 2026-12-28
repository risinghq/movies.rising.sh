<script setup lang="ts">
import { computed } from "vue";
import type { WrappedPersonStat } from "@/domain/insights/wrapped";
import ShowAll from "@/components/ui/ShowAll.vue";
import YearPerson from "./YearPerson.vue";

/** Portraits in the order of the year. The first one is four times as large as the others. */
const props = defineProps<{ people: readonly WrappedPersonStat[] }>();

/** A large portrait beside four small ones is a full rectangle. */
const MIN_FOR_LARGE = 5;
/** The large portrait takes four places, so nine people fill 2, 3, 4 or 6 columns. */
const SHOWN = 9;

const hasLarge = computed(() => props.people.length >= MIN_FOR_LARGE);
const isLong = computed(() => props.people.length > MIN_FOR_LARGE);
const isFolded = computed(() => props.people.length > SHOWN);
</script>

<template>
  <div class="year-people" :data-folded="isFolded ? '' : null">
    <ol class="portraits" :class="{ long: isLong }">
      <li
        v-for="(person, index) in people"
        :key="person.personId"
        :class="{ large: hasLarge && index === 0 }"
        :data-rest="index >= SHOWN ? '' : null"
      >
        <YearPerson :person="person" :sizes="hasLarge && index === 0 ? '32rem' : '12rem'" />
      </li>
    </ol>
    <ShowAll v-if="isFolded" :count="people.length" />
  </div>
</template>

<style scoped>
.year-people {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  container-type: inline-size;
}

.portraits {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.5rem 0.75rem;
}

.large {
  grid-column: span 2;
  font-size: 1.25rem;
}

@container (width >= 40rem) {
  .portraits {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 1.5rem 1rem;
  }

  /* The large portrait ends level with the second row beside it. */
  .large {
    --portrait-grow: 1;

    grid-row: span 2;
  }
}

@container (width >= 60rem) {
  .long {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
}
</style>
