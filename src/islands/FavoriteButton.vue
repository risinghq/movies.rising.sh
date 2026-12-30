<script setup lang="ts">
import { ref, shallowRef } from "vue";
import { Button } from "@risinghq/ui/vapor/button";
import { newSparks, type Spark } from "@/shared/sparks";
import { loginHref } from "@/shared/next-path";
import { leaveFor } from "@/shell/leave-for";

// The body /api/user/favorites takes for a title or a person.
type FavoriteTarget = { type: "media"; mediaId: string } | { type: "person"; personId: string };

const props = defineProps<{
  target: FavoriteTarget;
  initial: boolean;
  loggedIn: boolean;
}>();

/** Past the slowest spark in the styles below. */
const BURST_MS = 1000;

const favorited = ref(props.initial);
const error = ref("");
const sparks = shallowRef<Spark[]>([]);

function burst() {
  const thrown = newSparks();
  sparks.value = thrown;
  setTimeout(() => {
    if (sparks.value === thrown) sparks.value = [];
  }, BURST_MS);
}

async function save(isFavorite: boolean) {
  const res = await fetch("/api/user/favorites", {
    method: isFavorite ? "POST" : "DELETE",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(props.target),
  });
  if (res.ok) return;
  const payload = (await res.json()) as { error?: string };
  throw new Error(payload.error ?? "failed");
}

/** The heart answers the press at once and goes back if the server says no. The
 * button waits on the promise, so a second press cannot overtake this one. */
async function toggle() {
  if (!props.loggedIn) {
    return leaveFor(loginHref(location.pathname + location.search));
  }

  const isFavorite = !favorited.value;
  error.value = "";
  favorited.value = isFavorite;
  if (isFavorite) burst();

  try {
    await save(isFavorite);
  } catch (err) {
    favorited.value = !isFavorite;
    sparks.value = [];
    error.value = err instanceof Error ? err.message : "failed";
  }
}
</script>

<template>
  <Button
    class="favorite w-11 px-0 sm:w-9"
    :aria-label="favorited ? 'remove from favorites' : 'add to favorites'"
    :aria-pressed="favorited"
    :title="error || (favorited ? 'favorited' : 'favorite')"
    @click="toggle"
  >
    <svg class="heart" viewBox="0 0 24 24" aria-hidden="true">
      <path
        v-for="part in ['fill', 'line']"
        :key="part"
        :class="part"
        d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
      />
    </svg>
    <span class="sparks" aria-hidden="true">
      <span v-for="spark in sparks" :key="spark.id" class="spark" :style="spark.style" />
    </span>
    <span v-if="error" role="alert" class="sr-only">{{ error }}</span>
  </Button>
</template>

<style scoped>
.favorite {
  position: relative;
}

/* The heart already shows the new state while the server is asked. */
.favorite[aria-busy="true"] {
  opacity: 1;
  filter: none;
}

.heart {
  inline-size: 1.125rem;
  block-size: 1.125rem;
  overflow: visible;
  color: var(--fg-muted);
}

[aria-pressed="true"] .heart {
  color: var(--danger);
}

.line {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.fill {
  fill: currentColor;
  opacity: 0;
  transform: scale(0);
  transform-box: fill-box;
  transform-origin: center;
}

[aria-pressed="true"] .fill {
  opacity: 1;
  transform: none;
}

.sparks {
  position: absolute;
  inset: 50% auto auto 50%;
  pointer-events: none;
}

.spark {
  position: absolute;
  inline-size: var(--size);
  block-size: var(--size);
  margin: calc(var(--size) / -2);
  border-radius: 50%;
  background: oklch(0.72 0.19 var(--hue));
  opacity: 0;
}

@media (prefers-reduced-motion: no-preference) {
  .fill {
    transition:
      opacity 120ms ease-out,
      transform 160ms ease-out;
  }

  [aria-pressed="true"] .fill {
    transition:
      opacity 80ms ease-out,
      transform 420ms linear(0, 0.32 12%, 1.12 32%, 1.22 41%, 0.95 62%, 1.02 80%, 1);
  }

  /* Fast out of the heart, then slower, and gone before it stops. */
  .spark {
    animation:
      spark-fly var(--time) var(--wait) cubic-bezier(0.1, 0.7, 0.3, 1) both,
      spark-fade var(--time) var(--wait) cubic-bezier(0.6, 0, 0.9, 0.6) both;
  }
}

@keyframes spark-fly {
  from {
    transform: translate(0, 0);
  }
  to {
    transform: translate(var(--x), var(--y));
  }
}

@keyframes spark-fade {
  from {
    opacity: 1;
    scale: 1;
  }
  to {
    opacity: 0;
    scale: 0.2;
  }
}
</style>
