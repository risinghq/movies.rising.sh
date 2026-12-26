<script setup lang="ts">
import { computed } from "vue";
import { Link } from "@void/vue";
import type { TextPart } from "@/domain/voices/quotes";
import { dayText } from "@/shared/dates";
import { timestampText } from "@/shared/voices";

const props = defineProps<{
  /** The second at which the post comes to the film, when the list is about one. */
  startsAtSeconds?: number | null;
  featuring: readonly TextPart[];
  publishedBy: string | null;
  publishedOn: string | null;
}>();

const plain = (text: string): TextPart => ({ text, href: null });

const parts = computed(() => {
  const { startsAtSeconds, featuring, publishedBy, publishedOn } = props;
  const details = [
    typeof startsAtSeconds === "number" ? [plain(`at ${timestampText(startsAtSeconds)}`)] : [],
    featuring,
    publishedBy ? [plain(`on ${publishedBy}`)] : [],
    publishedOn ? [plain(dayText(publishedOn))] : [],
  ].filter((detail) => detail.length > 0);
  return details.flatMap((detail, index) => (index > 0 ? [plain(" · "), ...detail] : detail));
});
</script>

<template>
  <p v-if="parts.length" class="text-xs text-fg-subtle">
    <template v-for="(part, index) in parts" :key="index">
      <Link
        v-if="part.href"
        :href="part.href"
        class="rounded quiet-link underline underline-offset-2"
        >{{ part.text }}</Link
      >
      <template v-else>{{ part.text }}</template>
    </template>
  </p>
</template>
