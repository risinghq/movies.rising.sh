<script setup lang="ts">
import { computed, ref } from "vue";
import { auth } from "@/auth-client";
import ChipGroup from "@/components/ui/ChipGroup.vue";
import PanelSection from "@/components/ui/PanelSection.vue";
import { useSaveAction } from "@/composables/useSaveAction";
import { useSavedChoice } from "@/composables/useSavedChoice";
import type { AvatarColor, Visibility } from "@/shared/types/identity";
import AvatarPicker from "@/components/settings/AvatarPicker.vue";
import SettingsForm from "@/components/settings/SettingsForm.vue";
import SettingsRow from "@/components/settings/SettingsRow.vue";

const props = defineProps<{
  username: string | null;
  displayName: string;
  emoji: string | null;
  color: AvatarColor | null;
  visibility: Visibility;
}>();

const VISIBILITY_OPTIONS: { value: Visibility; label: string }[] = [
  { value: "private", label: "private" },
  { value: "public", label: "public" },
];

const emoji = ref(props.emoji);
const color = ref(props.color);
const savedAvatar = ref({ emoji: props.emoji, color: props.color });
const avatarSave = useSaveAction();
const canSaveAvatar = computed(
  () => emoji.value !== savedAvatar.value.emoji || color.value !== savedAvatar.value.color,
);

async function saveAvatar() {
  const next = { emoji: emoji.value, color: color.value };
  const isSaved = await avatarSave.run(() =>
    auth.updateUser({
      avatarEmoji: next.emoji ?? "",
      ...(next.color ? { avatarColor: next.color } : {}),
    }),
  );
  if (isSaved) savedAvatar.value = next;
}

const {
  choice: visibility,
  choose: chooseVisibility,
  error: visibilityError,
} = useSavedChoice(props.visibility, (choice) => auth.updateUser({ visibility: choice }));

const visibilityHint = computed(() =>
  visibility.value === "public" ? "anyone with the link can see it" : "only you can see it",
);
</script>

<template>
  <PanelSection title="profile">
    <SettingsForm :save="avatarSave" :can-save="canSaveAvatar" @submit="saveAvatar">
      <AvatarPicker v-model:emoji="emoji" v-model:color="color" :name="displayName" />
    </SettingsForm>

    <SettingsRow title="visibility" :hint="visibilityHint" :problem="visibilityError">
      <ChipGroup
        :model-value="visibility"
        label="visibility"
        :options="VISIBILITY_OPTIONS"
        @update:model-value="chooseVisibility"
      />
    </SettingsRow>

    <SettingsRow title="your page">
      <a v-if="username" :href="`/u/${username}`" class="accent-link text-sm">
        /u/{{ username }}
      </a>
      <a v-else href="/settings" class="accent-link text-sm">choose a username first</a>
    </SettingsRow>
  </PanelSection>
</template>
