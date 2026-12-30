<script setup lang="ts">
import { computed, ref } from "vue";
import type { HeardQuote } from "@/domain/voices/quotes";
import { useQuoteSequence } from "@/composables/useQuoteSequence";
import ConversationPassage from "@/components/voices/ConversationPassage.vue";
import ListeningRoom from "@/components/voices/ListeningRoom.vue";
import QuoteControls from "@/components/voices/QuoteControls.vue";

/** What a voice says about one title in one post, to read and to hear. */
const props = defineProps<{
  /** At least one, in the order they play. */
  quotes: HeardQuote[];
  film: { title: string; posterPath: string | null };
  postUrl: string;
  language: string;
}>();

const PREVIEW = 3;
const PHONE = "(width < 48rem)";

const sequence = useQuoteSequence(() => props.quotes);
const isOpen = ref(false);
const isRoomOpen = ref(false);

/** The first passages, and any that is playing. */
const shown = computed(() =>
  isOpen.value ? props.quotes : props.quotes.slice(0, Math.max(PREVIEW, sequence.index + 1)),
);

function openRoomOnPhone() {
  isRoomOpen.value = matchMedia(PHONE).matches;
}

function toggle() {
  if (!sequence.isPlaying) openRoomOnPhone();
  sequence.toggle();
}

function playFrom(index: number, seconds: number) {
  openRoomOnPhone();
  sequence.playFrom(index, seconds);
}

function closeRoom() {
  isRoomOpen.value = false;
  sequence.stop();
}
</script>

<template>
  <div class="flex min-w-0 flex-col gap-6">
    <div class="controls">
      <QuoteControls :sequence="sequence" :film-title="film.title" @toggle="toggle" />
    </div>

    <ol class="flex flex-col gap-10">
      <ConversationPassage
        v-for="(quote, index) in shown"
        :key="quote.id"
        :quote="quote"
        :sequence="sequence"
        :post-url="postUrl"
        :language="language"
        @play="(seconds) => playFrom(index, seconds)"
      />
    </ol>

    <button
      v-if="shown.length < quotes.length"
      type="button"
      class="accent-link inline-flex min-h-11 items-center self-start font-mono text-sm"
      @click="isOpen = true"
    >
      show {{ quotes.length - shown.length }} more
    </button>

    <ListeningRoom
      v-if="isRoomOpen"
      :sequence="sequence"
      :quotes="quotes"
      :film="film"
      :language="language"
      @close="closeRoom"
    />
  </div>
</template>

<style scoped>
/* In reach while a long passage is read. */
.controls {
  position: sticky;
  z-index: 1;
  inset-block-start: 0;
  max-inline-size: 42rem;
  padding-block: 0.5rem;
  background: var(--bg);
}
</style>
