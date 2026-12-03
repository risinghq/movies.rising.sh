<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "@void/vue";
import { loginHref } from "@/shared/next-path";

// The body /api/user/favorites takes for a title or a person.
type FavoriteTarget = { type: "media"; mediaId: string } | { type: "person"; personId: string };

const props = defineProps<{
  target: FavoriteTarget;
  initial: boolean;
  loggedIn: boolean;
}>();

const router = useRouter();
const favorited = ref(props.initial);
const saving = ref(false);
const error = ref("");
// Bumping the key remounts the icon so the keyframe replays on each toggle.
const pulse = ref(0);

async function toggle() {
  if (!props.loggedIn) {
    void router.visit(loginHref(location.pathname + location.search));
    return;
  }

  saving.value = true;
  error.value = "";
  try {
    const res = await fetch("/api/user/favorites", {
      method: favorited.value ? "DELETE" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(props.target),
    });
    if (!res.ok) {
      const payload = (await res.json()) as { error?: string };
      throw new Error(payload.error ?? "failed");
    }
    favorited.value = !favorited.value;
    pulse.value++;
  } catch (err) {
    error.value = err instanceof Error ? err.message : "failed";
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <button
    type="button"
    class="title-icon-button"
    :aria-label="favorited ? 'remove from favorites' : 'add to favorites'"
    :aria-pressed="favorited ? 'true' : 'false'"
    :disabled="saving"
    :title="error || (favorited ? 'favorited' : 'favorite')"
    @click="toggle"
  >
    <span
      :key="pulse"
      class="size-4"
      :class="[
        favorited ? 'i-lucide:heart text-red-400' : 'i-lucide:heart text-fg-muted',
        pulse > 0 ? (favorited ? 'pulse-spring' : 'pulse-settle') : '',
      ]"
      aria-hidden="true"
    />
    <span v-if="error" role="alert" class="sr-only">{{ error }}</span>
  </button>
</template>

<style scoped>
.pulse-spring {
  animation: heart-spring 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.pulse-settle {
  animation: heart-settle 0.3s ease;
}

@keyframes heart-spring {
  0% {
    transform: scale(1);
  }
  15% {
    transform: scale(0.8);
  }
  45% {
    transform: scale(1.4);
  }
  70% {
    transform: scale(0.95);
  }
  100% {
    transform: scale(1);
  }
}

@keyframes heart-settle {
  0% {
    transform: scale(1);
  }
  35% {
    transform: scale(0.85);
  }
  100% {
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .pulse-spring,
  .pulse-settle {
    animation: none;
  }
}
</style>
