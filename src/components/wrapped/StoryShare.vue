<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import { canvasToBlob, paintShareCard, type ShareInks } from "./share-card";
import type { StorySlide } from "./story";

const props = defineProps<{
  slide: StorySlide;
  url: string;
  footer: string;
  /** Filled on the last slide, where sharing is the next thing to do. */
  prominent: boolean;
}>();

type Progress = "ready" | "painting" | "saved" | "failed";

const LABELS: Record<Progress, string> = {
  ready: "share this card",
  painting: "making the card…",
  saved: "card saved",
  failed: "that failed, try again",
};

const progress = ref<Progress>("ready");
const button = useTemplateRef<HTMLButtonElement>("button");
const whatsapp = computed(() => `https://wa.me/?text=${encodeURIComponent(props.url)}`);

// The stage names its colours. A computed style gives them as values a canvas can paint with.
function inksOnStage(): ShareInks {
  const stage = getComputedStyle(button.value!.closest("[data-story]")!);
  return { paper: stage.backgroundColor, ink: stage.color, accent: stage.accentColor };
}

function download(file: File) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  URL.revokeObjectURL(link.href);
}

async function paintFile(): Promise<File> {
  const canvas = document.createElement("canvas");
  await paintShareCard(canvas, props.slide, inksOnStage(), props.footer);

  const blob = await canvasToBlob(canvas);
  if (!blob) throw new Error("The browser gave no picture for the card");
  return new File([blob], `wrapped-${props.slide.id}.png`, { type: "image/png" });
}

async function handOver(file: File): Promise<Progress> {
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], url: props.url });
    return "ready";
  }
  download(file);
  return "saved";
}

// Closing the share sheet rejects with an AbortError, which is not a failure.
function progressAfter(error: unknown): Progress {
  return error instanceof DOMException && error.name === "AbortError" ? "ready" : "failed";
}

async function share() {
  progress.value = "painting";
  progress.value = await paintFile().then(handOver).catch(progressAfter);
}
</script>

<template>
  <div class="share">
    <button
      ref="button"
      type="button"
      class="share-button"
      :class="{ prominent }"
      :disabled="progress === 'painting'"
      @click="share"
    >
      <span class="i-lucide:share" aria-hidden="true" />
      <span aria-live="polite">{{ LABELS[progress] }}</span>
    </button>
    <a v-if="progress === 'saved'" :href="whatsapp" target="_blank" rel="noopener" class="send">
      send the link on WhatsApp
    </a>
  </div>
</template>

<style scoped>
.share {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 1rem;
}

.share-button {
  display: flex;
  min-block-size: 2.75rem;
  align-items: center;
  gap: 0.5rem;
  padding-inline: 1rem;
  border: 1px solid color-mix(in oklab, currentColor 35%, transparent);
  border-radius: 999px;
  transition: scale 0.16s var(--ease-out);
}

.share-button:active {
  scale: 0.97;
}

.share-button:disabled {
  opacity: 0.6;
}

.prominent {
  border-color: transparent;
  background: var(--story-ink);
  color: var(--story-paper);
  font-weight: 600;
}

.send {
  padding-block: 0.75rem;
  text-decoration: underline;
  text-underline-offset: 0.3em;
}

.share-button:focus-visible,
.send:focus-visible {
  outline: 2px solid var(--story-ink);
  outline-offset: 2px;
}

@media (hover: hover) and (pointer: fine) {
  .share-button:not(.prominent):hover {
    background: color-mix(in oklab, currentColor 15%, transparent);
  }
}
</style>
