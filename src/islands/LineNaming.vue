<script setup lang="ts">
import { computed, nextTick, reactive, ref } from "vue";
import CastPicker from "@/components/voices/CastPicker.vue";
import { player } from "@/composables/useClipPlayer";
import { useLinePlayer } from "@/composables/useLinePlayer";
import type { Passage } from "@/domain/voices/line-names";
import type { CastMember } from "@/domain/voices/people";
import { countText, timestampText } from "@/shared/voices";

/** Listens to a post line by line and says who talks. */
const props = defineProps<{
  voice: { slug: string; language: string };
  postSlug: string;
  cast: CastMember[];
  passages: Passage[];
  /** The next post with lines to name. */
  next: { title: string; href: string } | null;
}>();

type NamedLine = Passage["lines"][number] & {
  id: string;
  clip: string;
  src: string;
  index: number;
  /** Whether the choices are shown for a line that has an answer. */
  isChanging: boolean;
  isSaving: boolean;
  error: string;
};

const passages = reactive(
  props.passages.map((passage) => ({
    ...passage,
    lines: passage.lines.map((line, index): NamedLine => ({
      ...line,
      id: `${passage.clip}:${index}`,
      clip: passage.clip,
      src: passage.src,
      index,
      isChanging: false,
      isSaving: false,
      error: "",
    })),
  })),
);
const lines = computed(() => passages.flatMap((passage) => passage.lines));
const unnamed = computed(() => lines.value.filter(needsName));

// Chosen once, so a passage stays in place after its last line gets a name.
const incomplete = new Set(passages.filter((passage) => passage.lines.some(needsName)));
const showsAll = ref(incomplete.size === 0);
const shown = computed(() =>
  passages.filter((passage) => showsAll.value || incomplete.has(passage)),
);

const pickers = new Map<string, InstanceType<typeof CastPicker>>();
const ending = ref<HTMLElement | null>(null);
const linePlayer = useLinePlayer<NamedLine>();

function needsName(line: Passage["lines"][number]) {
  return line.speaker === null && !line.unclear;
}

function isOpen(line: NamedLine) {
  return needsName(line) || line.isChanging;
}

function nameOf(line: NamedLine) {
  return props.cast.find((person) => person.slug === line.speaker)?.name ?? "can't tell";
}

function keepPicker(line: NamedLine, picker: unknown) {
  if (picker) pickers.set(line.id, picker as InstanceType<typeof CastPicker>);
  else pickers.delete(line.id);
}

async function change(line: NamedLine) {
  line.isChanging = true;
  await nextTick();
  pickers.get(line.id)?.focus();
}

/** Goes to the next line without a name and plays it, or to the end of the page. */
async function moveOn(from: NamedLine) {
  const place = lines.value.indexOf(from);
  const line = lines.value.find((other, index) => index > place && needsName(other));
  const target = line ?? unnamed.value[0];

  await nextTick();
  if (!target) return ending.value?.focus();
  pickers.get(target.id)?.focus();
  linePlayer.play(target.src, target);
}

async function save(line: NamedLine): Promise<string> {
  try {
    const response = await fetch("/api/admin/line-name", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        voiceSlug: props.voice.slug,
        postSlug: props.postSlug,
        clip: line.clip,
        line: line.index,
        text: line.text,
        speaker: line.speaker,
      }),
    });
    if (response.ok) return "";
    const answer = (await response.json().catch(() => ({}))) as { error?: string };
    return answer.error ?? "not saved. choose again";
  } catch {
    return "no connection. choose again";
  }
}

async function choose(line: NamedLine, speaker: string | null) {
  if (line.isSaving) return;
  const before = { speaker: line.speaker, unclear: line.unclear };
  const wasUnnamed = needsName(line);

  Object.assign(line, { speaker, unclear: speaker === null, isChanging: false, isSaving: true });
  line.error = "";
  void (wasUnnamed ? moveOn(line) : nextTick(() => document.getElementById(line.id)?.focus()));

  line.error = await save(line);
  line.isSaving = false;
  if (line.error) Object.assign(line, before, { isChanging: true });
}
</script>

<template>
  <div class="flex max-w-3xl flex-col gap-10 font-mono">
    <p role="status" class="count">
      {{ unnamed.length ? `${countText(unnamed.length, "line")} without a name` : "all named" }}
    </p>

    <section v-for="passage in shown" :key="passage.clip" class="flex flex-col gap-4">
      <h2 class="text-sm text-fg-muted">{{ passage.film }}</h2>

      <ol class="flex flex-col gap-5">
        <li v-for="line in passage.lines" :key="line.id" class="line">
          <button
            type="button"
            class="play focus-ring"
            :aria-label="`${linePlayer.isPlaying(line) ? 'pause' : 'play'} “${line.text}”`"
            @click="linePlayer.toggle(line.src, line)"
          >
            <span
              :class="linePlayer.isPlaying(line) ? 'i-lucide:pause' : 'i-lucide:play'"
              class="size-3.5"
              aria-hidden="true"
            />
            {{ timestampText(Math.floor(line.startsAt)) }}
          </button>

          <div class="flex min-w-0 flex-col items-start gap-2">
            <button
              v-if="!isOpen(line)"
              :id="line.id"
              type="button"
              class="name focus-ring"
              :aria-label="`${nameOf(line)}, change`"
              @click="change(line)"
            >
              {{ nameOf(line) }}
            </button>
            <p :lang="voice.language" class="text" :class="{ open: isOpen(line) }">
              {{ line.text }}
            </p>
            <CastPicker
              v-if="isOpen(line)"
              :ref="(picker) => keepPicker(line, picker)"
              :cast="cast"
              :text="line.text"
              @choose="(speaker) => choose(line, speaker)"
            />
            <p role="alert" class="text-xs text-danger empty:hidden">{{ line.error }}</p>
          </div>
        </li>
      </ol>
    </section>

    <p v-if="player.state === 'failed'" role="alert" class="text-xs text-danger">
      the clip did not load. press play again
    </p>

    <button
      v-if="!showsAll"
      type="button"
      class="accent-link inline-flex min-h-11 items-center self-start"
      @click="showsAll = true"
    >
      show {{ countText(passages.length - incomplete.size, "passage") }} with every name
    </button>

    <p ref="ending" tabindex="-1" class="text-sm outline-none">
      <a v-if="next" :href="next.href" class="accent-link inline-flex min-h-11 items-center">
        next: {{ next.title }}
      </a>
      <a v-else href="/admin/talk" class="accent-link inline-flex min-h-11 items-center">
        back to the list
      </a>
    </p>
  </div>
</template>

<style scoped>
.count {
  position: sticky;
  z-index: 1;
  inset-block-start: 0;
  padding-block: 0.75rem;
  background: var(--bg);
  color: var(--fg-muted);
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}

.line {
  display: grid;
  grid-template-columns: 4.5rem minmax(0, 1fr);
  gap: 0.75rem;
}

.play {
  display: inline-flex;
  align-items: center;
  align-self: start;
  gap: 0.5rem;
  min-block-size: 2.75rem;
  margin-block-start: -0.75rem;
  border-radius: 0.375rem;
  color: var(--fg-muted);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}

.name {
  position: relative;
  border-radius: 0.25rem;
  color: var(--fg-muted);
  font-size: 0.75rem;
}

/* A finger needs more room than the name takes. */
.name::after {
  position: absolute;
  inset: -0.75rem -0.5rem;
  content: "";
}

.text {
  color: var(--fg-muted);
  font-size: 0.875rem;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.text.open {
  color: var(--fg);
}

@media (hover: hover) and (pointer: fine) {
  .play:hover,
  .name:hover {
    color: var(--fg);
  }
}
</style>
