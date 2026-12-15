<script setup lang="ts">
import { computed, ref } from "vue";
import { canvasToBlob, paintShareCard } from "./share-card";
import type { StorySlide } from "./story";

const props = defineProps<{ slide: StorySlide; tint: string; url: string; footer: string }>();

const busy = ref(false);
const saved = ref(false);

const whatsapp = computed(() => `https://wa.me/?text=${encodeURIComponent(props.url)}`);

function download(blob: Blob) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `wrapped-${props.slide.id}.png`;
  link.click();
  URL.revokeObjectURL(link.href);
}

async function share() {
  busy.value = true;
  saved.value = false;
  try {
    const canvas = document.createElement("canvas");
    await paintShareCard(canvas, props.slide, props.tint, props.footer);
    const blob = await canvasToBlob(canvas);
    if (!blob) return;
    const file = new File([blob], `wrapped-${props.slide.id}.png`, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], url: props.url });
    } else {
      download(blob);
      saved.value = true;
    }
  } catch (error) {
    // Closing the share sheet rejects with AbortError; that is not a failure.
    if (!(error instanceof DOMException && error.name === "AbortError")) throw error;
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="flex items-center gap-2 text-xs font-mono">
    <a
      v-if="saved"
      :href="whatsapp"
      target="_blank"
      rel="noopener"
      class="rounded-full px-3 py-2 text-white/80"
    >
      saved · send link on WhatsApp
    </a>
    <button
      type="button"
      class="rounded-full border px-3 py-2 disabled:opacity-50"
      :style="{ borderColor: tint, color: tint }"
      :disabled="busy"
      @click="share"
    >
      {{ busy ? "preparing…" : "share this card" }}
    </button>
  </div>
</template>
