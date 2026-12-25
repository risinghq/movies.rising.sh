<script setup lang="ts">
import { computed, ref } from "vue";
import type { Opinion } from "@/read-models/opinions";
import { isHeard } from "@/shared/spoken-words";
import OpinionCard from "./OpinionCard.vue";

const props = defineProps<{ opinions: readonly Opinion[] }>();

const cards = ref<InstanceType<typeof OpinionCard>[]>([]);
const heard = computed(() => props.opinions.filter((opinion) => isHeard(opinion.quote)));

function heardAfter(opinion: Opinion) {
  const position = heard.value.indexOf(opinion);
  return position < 0 ? undefined : heard.value[position + 1];
}

function playAfter(opinion: Opinion) {
  const next = heardAfter(opinion);
  cards.value.find((card) => card.$props.opinion.quote.id === next?.quote.id)?.play();
}
</script>

<template>
  <div class="grid gap-x-10 gap-y-12 lg:grid-cols-2">
    <OpinionCard
      v-for="opinion in opinions"
      :key="opinion.quote.id"
      ref="cards"
      :opinion="opinion"
      :next-film="heardAfter(opinion)?.film.title"
      @next="playAfter(opinion)"
    />
  </div>
</template>
