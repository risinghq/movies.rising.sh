<script setup lang="ts">
import { computed } from "vue";
import Avatar from "@/components/identity/Avatar.vue";
import { AVATAR_COLOR_HEX } from "@/components/identity/avatar";
import TextField from "@/components/ui/TextField.vue";
import { AVATAR_COLORS, type AvatarColor } from "@/shared/types/identity";

defineProps<{ name: string }>();
const emoji = defineModel<string | null>("emoji", { required: true });
const color = defineModel<AvatarColor | null>("color", { required: true });

// One symbol only. An empty field goes back to the first letter of the name.
const emojiText = computed({
  get: () => emoji.value ?? "",
  set: (text) => {
    const [first] = text.trim();
    emoji.value = first ?? null;
  },
});
</script>

<template>
  <div class="flex items-start gap-4">
    <Avatar :emoji="emoji" :color="color" :name="name" :size="56" />

    <div class="flex min-w-0 flex-col gap-3">
      <TextField
        id="avatar-emoji"
        v-model="emojiText"
        label="emoji"
        type="text"
        maxlength="8"
        autocomplete="off"
        class="w-20"
      />

      <div class="-ml-2.5 flex flex-wrap sm:-ml-1.5" role="group" aria-label="avatar color">
        <button
          v-for="option in AVATAR_COLORS"
          :key="option"
          type="button"
          class="grid size-11 place-items-center rounded-full focus-ring sm:size-9"
          :aria-label="option"
          :aria-pressed="color === option"
          @click="color = option"
        >
          <span
            class="size-6 rounded-full"
            :class="color === option ? 'ring-2 ring-fg ring-offset-2 ring-offset-bg-subtle' : ''"
            :style="{ background: AVATAR_COLOR_HEX[option] }"
          />
        </button>
      </div>
    </div>
  </div>
</template>
