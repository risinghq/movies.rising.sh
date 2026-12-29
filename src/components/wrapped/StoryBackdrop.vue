<script lang="ts">
import type { StorySlide } from "./story";

type Backdrop = "leader" | "searchlights" | "rays" | "strips" | "projector";

const OF_GROUND: Record<StorySlide["ground"], Backdrop> = {
  blue: "leader",
  rose: "searchlights",
  gold: "rays",
  violet: "strips",
  dark: "projector",
};

/** A picture that fills the screen moves by itself. */
const PICTURES: StorySlide["scene"]["kind"][] = ["film", "person", "podium"];
</script>

<script setup lang="ts">
import { computed } from "vue";

/**
 * What moves behind a slide, from the cinema: the countdown before the film, the lights of a
 * premiere, the rays of a title card, the running film, and the projector.
 */
const props = defineProps<{ slide: StorySlide }>();

const backdrop = computed(() =>
  PICTURES.includes(props.slide.scene.kind) ? null : OF_GROUND[props.slide.ground],
);
</script>

<template>
  <div class="backdrop" aria-hidden="true">
    <div v-if="backdrop === 'leader'" class="leader">
      <div class="half right"><div class="leaf" /></div>
      <div class="half left"><div class="leaf" /></div>
      <div class="marks" />
    </div>

    <template v-else-if="backdrop === 'searchlights'">
      <div class="searchlight" />
      <div class="searchlight" />
      <div class="searchlight" />
    </template>

    <div v-else-if="backdrop === 'rays'" class="rays" />

    <div v-else-if="backdrop === 'strips'" class="strips">
      <div class="strip" />
      <div class="strip" />
    </div>

    <div v-else-if="backdrop === 'projector'" class="beam"><div class="dust" /></div>
  </div>
</template>

<style scoped>
.backdrop {
  --light: oklch(1 0 0 / 0.2);

  position: absolute;
  z-index: 0;
  overflow: hidden;
  background: var(--story-paper);
  inset: 0;
  pointer-events: none;
}

/* The countdown: a hand goes round and the turn behind it lights up. A leaf hides behind the
   other half until its turn comes, so only a rotation moves. */
.leader,
.rays {
  position: absolute;
  inline-size: 150vmax;
  block-size: 150vmax;
  inset-block-start: calc(42% - 75vmax);
  inset-inline-start: calc(50% - 75vmax);
}

.half {
  position: absolute;
  overflow: hidden;
  inline-size: 50%;
  inset-block: 0;
}

.right {
  inset-inline-end: 0;
}

.leaf {
  block-size: 100%;
  background: var(--light);
}

.right .leaf {
  transform-origin: 0 50%;
}

.left .leaf {
  transform-origin: 100% 50%;
}

.marks {
  --line: oklch(1 0 0 / 0.35);

  position: absolute;
  background:
    linear-gradient(var(--line), var(--line)) 50% / 2px 100% no-repeat,
    linear-gradient(var(--line), var(--line)) 50% / 100% 2px no-repeat,
    radial-gradient(
      closest-side,
      transparent calc(42vmin - 2px),
      var(--line) calc(42vmin - 1px) calc(42vmin + 1px),
      transparent calc(42vmin + 2px) calc(47vmin - 2px),
      var(--line) calc(47vmin - 1px) calc(47vmin + 1px),
      transparent calc(47vmin + 2px)
    );
  inset: 0;
}

/* Beams that stand below the screen and sweep the sky over it. */
.searchlight {
  position: absolute;
  background: linear-gradient(to top, oklch(1 0 0 / 0.42), oklch(1 0 0 / 0.1));
  block-size: 150vmax;
  clip-path: polygon(47% 100%, 0 0, 100% 0, 53% 100%);
  inline-size: 46vmax;
  inset-block-end: -8vmax;
  inset-inline-start: calc(12% - 23vmax);
  rotate: -10deg;
  transform-origin: 50% 100%;
}

.searchlight:nth-child(2) {
  inset-inline-start: calc(88% - 23vmax);
  rotate: 14deg;
}

.searchlight:nth-child(3) {
  inset-inline-start: calc(50% - 23vmax);
  rotate: 40deg;
}

.rays {
  background: repeating-conic-gradient(var(--light) 0 15deg, transparent 0 30deg);
}

/* Two lengths of film cross the screen, one each way. */
.strips {
  position: absolute;
  display: flex;
  justify-content: space-between;
  inset: -40vmax -8vmin;
  rotate: 18deg;
}

.strip {
  --wide: 46vmin;
  --frame: calc(var(--wide) * 0.8);

  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 80'%3E%3Cpath fill='white' fill-rule='evenodd' d='M0 0h100v80H0zM21 4h58a3 3 0 0 1 3 3v66a3 3 0 0 1-3 3H21a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM5 5h8v10H5zM5 25h8v10H5zM5 45h8v10H5zM5 65h8v10H5zM87 5h8v10h-8zM87 25h8v10h-8zM87 45h8v10h-8zM87 65h8v10h-8z'/%3E%3C/svg%3E")
    0 0 / 100% var(--frame);
  inline-size: var(--wide);
  margin-block-end: calc(var(--frame) * -1);
  opacity: 0.28;
}

/* The light of the projector, and the dust in it. */
.beam {
  position: absolute;
  background: linear-gradient(
    to bottom,
    oklch(0.9 0.07 75 / 0.42),
    oklch(0.9 0.07 75 / 0.1) 45%,
    transparent 80%
  );
  block-size: 130vmax;
  clip-path: polygon(48% 0, 52% 0, 100% 100%, 0 100%);
  inline-size: 90vmax;
  inset-block-start: -6vmax;
  inset-inline-end: -40vmax;
  rotate: 24deg;
  transform-origin: 50% 0;
}

.dust {
  --mote: oklch(0.95 0.04 85 / 0.35);

  position: absolute;
  background-image:
    radial-gradient(circle at 20% 30%, var(--mote) 1px, transparent 2px),
    radial-gradient(circle at 70% 12%, var(--mote) 1.5px, transparent 2.5px),
    radial-gradient(circle at 45% 64%, var(--mote) 1px, transparent 2px),
    radial-gradient(circle at 88% 78%, var(--mote) 2px, transparent 3px),
    radial-gradient(circle at 8% 90%, var(--mote) 1px, transparent 2px);
  background-size: 14rem 14rem;
  inset: -14rem 0 0;
}

@media (prefers-reduced-motion: reduce) {
  .left .leaf {
    visibility: hidden;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .right .leaf {
    animation: first-half 4s linear infinite;
  }

  .left .leaf {
    animation: second-half 4s linear infinite;
  }

  .searchlight {
    animation: sweep 7s ease-in-out infinite alternate;
  }

  .searchlight:nth-child(2) {
    animation-direction: alternate-reverse;
    animation-duration: 8.5s;
  }

  .searchlight:nth-child(3) {
    animation-delay: -4s;
    animation-duration: 11s;
  }

  .rays {
    animation: turn 48s linear infinite;
  }

  .strip {
    animation: run 2.6s linear infinite;
  }

  .strip:nth-child(2) {
    animation-direction: reverse;
    animation-duration: 3.8s;
  }

  .beam {
    animation: sway 9s ease-in-out infinite alternate;
  }

  .dust {
    animation: fall 16s linear infinite;
  }
}

@keyframes first-half {
  from {
    transform: rotate(-180deg);
  }

  50%,
  to {
    transform: none;
  }
}

@keyframes second-half {
  from,
  50% {
    transform: rotate(-180deg);
  }

  to {
    transform: none;
  }
}

@keyframes sweep {
  from {
    transform: rotate(-16deg);
  }

  to {
    transform: rotate(16deg);
  }
}

@keyframes turn {
  to {
    transform: rotate(1turn);
  }
}

@keyframes run {
  to {
    transform: translateY(calc(var(--frame) * -1));
  }
}

@keyframes sway {
  from {
    transform: rotate(-7deg);
  }

  to {
    transform: rotate(9deg);
  }
}

@keyframes fall {
  to {
    transform: translate(0, 14rem);
  }
}
</style>
