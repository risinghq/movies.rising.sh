<script setup lang="ts">
import { computed, ref } from "vue";
import type { Opinion } from "@/read-models/opinions";
import { isHeard } from "@/shared/spoken-words";
import OpinionCard from "@/components/voices/OpinionCard.vue";

const props = defineProps<{ opinions: readonly Opinion[] }>();

const cards = ref<InstanceType<typeof OpinionCard>[]>([]);
const heard = computed(() => props.opinions.filter((opinion) => opinion.quotes.some(isHeard)));

function heardAfter(opinion: Opinion) {
  const position = heard.value.indexOf(opinion);
  return position < 0 ? undefined : heard.value[position + 1];
}

function playAfter(opinion: Opinion) {
  const next = heardAfter(opinion);
  cards.value.find((card) => card.$props.opinion.id === next?.id)?.play();
}
</script>

<template>
  <div class="grid gap-x-10 gap-y-12 lg:grid-cols-2">
    <OpinionCard
      v-for="opinion in opinions"
      :key="opinion.id"
      ref="cards"
      :opinion="opinion"
      :next-film="heardAfter(opinion)?.film.title"
      @next="playAfter(opinion)"
    />
  </div>
</template>
