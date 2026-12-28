<script setup lang="ts">
import { computed } from "vue";
import { guessPicture } from "./story-pictures";
import type { StoryGuess } from "./story";

const props = defineProps<{ guess: StoryGuess }>();
defineEmits<{ pick: [option: number] }>();

const longest = computed(() => Math.max(...props.guess.options.map(({ label }) => label.length)));
</script>

<template>
  <div class="guess">
    <h2 class="question">{{ guess.question }}</h2>
    <div class="options" :class="guess.show" :style="{ '--letters': longest }">
      <button
        v-for="(option, position) in guess.options"
        :key="option.label"
        type="button"
        class="option"
        :style="{ '--i': position }"
        @click="$emit('pick', position)"
      >
        <img
          v-if="option.image"
          :src="guessPicture(option.image, guess.show)"
          alt=""
          class="picture"
        />
        <span class="label">{{ option.label }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.guess {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template: auto minmax(0, 1fr) / minmax(0, 1fr);
  gap: 1.5rem;
  padding: var(--story-inset);
}

.question {
  max-inline-size: 24ch;
  font-size: clamp(1.75rem, 5vmin, 3.5rem);
  font-weight: 700;
  letter-spacing: -0.04em;
  line-height: 1.05;
  text-wrap: balance;
}

/* In a band, the eyes are what is left of a face. */
.face .picture {
  object-position: 50% 36%;
}

/* Bands on an upright screen, and columns on a wide one. */
.options {
  display: grid;
  gap: 0.75rem;
  grid-auto-rows: minmax(0, 1fr);
}

.option {
  position: relative;
  display: flex;
  overflow: hidden;
  min-inline-size: 0;
  align-items: end;
  padding: 1rem;
  border-radius: 0.75rem;
  background: color-mix(in oklab, currentColor 12%, transparent);
  container-type: inline-size;
  pointer-events: auto;
  text-align: start;
  transition: scale 0.16s var(--ease-out);
}

.option:active {
  scale: 0.97;
}

.option:focus-visible {
  outline: 3px solid currentColor;
  outline-offset: 3px;
}

.picture {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
  object-position: 50% 22%;
}

.option:has(.picture)::after {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, oklch(0 0 0 / 0.8), transparent 60%);
  content: "";
}

.label {
  position: relative;
  z-index: 1;
  min-inline-size: 0;
  font-size: 1.125rem;
  font-weight: 600;
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.word .option {
  align-items: center;
}

.word .label {
  font-size: min(calc(100cqi / (var(--letters) * 0.6)), 4.5rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  white-space: nowrap;
}

@media (orientation: landscape) {
  .poster,
  .face {
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    grid-template-rows: minmax(0, 1fr);
  }

  .option {
    padding: 1.5rem;
  }

  .label {
    font-size: 1.5rem;
  }
}

@media (orientation: landscape) and (height < 32rem) {
  .word .option {
    padding-block: 0;
  }

  .word .label {
    font-size: min(calc(100cqi / (var(--letters) * 0.6)), 7vh);
  }
}

@media (hover: hover) and (pointer: fine) {
  .picture {
    transition: scale 0.4s var(--ease-out);
  }

  .option:hover .picture {
    scale: 1.03;
  }

  .word .option:hover {
    background: color-mix(in oklab, currentColor 22%, transparent);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .option {
    animation: rise 0.5s var(--ease-out) calc(var(--i) * 70ms) backwards;
  }
}

@media (prefers-reduced-motion: reduce) {
  .option,
  .picture {
    transition: none;
  }
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(1rem);
  }
}
</style>
