<script setup lang="ts">
import { computed } from "vue";
import type { WrappedPersonStat } from "@/domain/insights/wrapped";
import ShowAll from "@/components/ui/ShowAll.vue";
import YearPerson from "./YearPerson.vue";

/** Portraits in the order of the year. They stay smaller than the posters of the favorites. */
const props = defineProps<{ people: readonly WrappedPersonStat[] }>();

/** Fills whole rows of 3, 4 or 6. */
const SHOWN = 12;

const isFolded = computed(() => props.people.length > SHOWN);
</script>

<template>
  <div class="year-people" :data-folded="isFolded ? '' : null">
    <ol class="portraits">
      <li
        v-for="(person, index) in people"
        :key="person.personId"
        :data-rest="index >= SHOWN ? '' : null"
      >
        <YearPerson :person="person" />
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
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.5rem 0.75rem;
}

@container (width >= 36rem) {
  .portraits {
    gap: 1.5rem 1rem;
  }
}

@container (width >= 48rem) {
  .portraits {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
}
</style>
