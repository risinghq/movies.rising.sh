<script setup lang="ts">
import { onMounted, useTemplateRef } from "vue";
import type { StoryStop } from "../story";

/** A number that counts up, and slows down at each stop on its way. */
const props = defineProps<{
  figure: number;
  stops: StoryStop[];
  delay: number;
  duration: number;
}>();

const digits = useTemplateRef<HTMLElement>("digits");

onMounted(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const passed = [0, ...props.stops.map(({ at }) => at), props.figure];
  const legs = passed.map((count) => ({ "--count": count, easing: "ease-out" }));
  const { delay, duration } = props;
  digits.value?.animate(legs, { delay, duration, fill: "backwards" });
});
</script>

<template>
  <div class="figure-scene" :style="{ '--letters': String(figure).length }">
    <p class="sr-only">{{ figure }}</p>
    <p ref="digits" class="digits" :style="{ '--count': figure }" aria-hidden="true" />
  </div>
</template>

<style scoped>
@property --count {
  inherits: false;
  initial-value: 0;
  syntax: "<integer>";
}

/* A digit of the mono face is 0.6em wide. */
.digits {
  counter-reset: count var(--count);
  font-size: min(calc(100cqi / (var(--letters) * 0.6)), 62cqb);
  font-variant-numeric: tabular-nums;
  font-weight: 800;
  letter-spacing: -0.05em;
  line-height: 0.8;
}

.digits::before {
  content: counter(count);
}
</style>
