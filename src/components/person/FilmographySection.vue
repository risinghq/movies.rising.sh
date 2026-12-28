<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import type { FilmographyView } from "@/shared/types/metadata";
import { FIRST_BATCH } from "@/domain/catalog/filmography";
import PosterCard from "@/components/media/PosterCard.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";

const props = defineProps<{ department: string; items: FilmographyView[]; clamped: boolean }>();

// Cards render a batch at a time as the reader nears the end, so a long
// career does not mount hundreds of cards up front.
const expanded = ref(false);
const limit = ref(FIRST_BATCH);
const heading = computed(() => `${props.department.toLowerCase()} · ${props.items.length}`);
const folded = computed(() => props.clamped && !expanded.value);
const canExpand = computed(() => folded.value && props.items.length > 6);
const visible = computed(() =>
  folded.value ? props.items.slice(0, 12) : props.items.slice(0, limit.value),
);
const hasMore = computed(() => !folded.value && limit.value < props.items.length);

// Two rows hold 6, 8 or 12 cards (3, 4 or 6 columns); the button hides at the
// widths where nothing is cut.
const overflowClass = computed(() => {
  const count = props.items.length;
  if (count > 12) return "";
  return count > 8 ? "md:hidden" : "sm:hidden";
});

const sentinel = ref<HTMLElement>();
let observer: IntersectionObserver | undefined;
watch(sentinel, (el) => {
  observer?.disconnect();
  if (!el) return;
  observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      limit.value += FIRST_BATCH;
      // An observer fires on change only; observing again reports a sentinel
      // that is still in range after the batch rendered.
      observer?.unobserve(el);
      observer?.observe(el);
    },
    { rootMargin: "600px 0px" },
  );
  observer.observe(el);
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <section class="flex flex-col gap-4">
    <SectionTitle>{{ heading }}</SectionTitle>
    <div
      class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-x-4 gap-y-5"
      :class="{ 'two-rows': folded }"
    >
      <PosterCard v-for="f in visible" :key="f.key" v-bind="f" />
    </div>
    <div v-if="hasMore" ref="sentinel" class="h-px" aria-hidden="true" />
    <button
      v-if="canExpand"
      type="button"
      class="self-start text-xs font-mono text-fg-muted hover:text-accent transition-colors"
      :class="overflowClass"
      @click="expanded = true"
    >
      show all {{ items.length }}
    </button>
  </section>
</template>

<style scoped>
.two-rows > :nth-child(n + 7) {
  display: none;
}

@media (min-width: 640px) {
  .two-rows > :nth-child(n + 7) {
    display: flex;
  }
  .two-rows > :nth-child(n + 9) {
    display: none;
  }
}

@media (min-width: 768px) {
  .two-rows > :nth-child(n + 9) {
    display: flex;
  }
  .two-rows > :nth-child(n + 13) {
    display: none;
  }
}
</style>
