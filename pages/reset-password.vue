<script setup lang="ts">
import { ref } from "vue";
import { auth } from "void/client";
import { useRouter } from "@void/vue";
import { Button } from "@risinghq/ui/vapor/button";
import type { Props } from "./reset-password.server";
import AuthPage from "@/components/auth/AuthPage.vue";
import ButtonLink from "@/components/ui/ButtonLink.vue";
import ErrorText from "@/components/ui/ErrorText.vue";
import TextField from "@/components/ui/TextField.vue";
import { useSaveAction } from "@/composables/useSaveAction";

const props = defineProps<Props>();
const router = useRouter();
const newPassword = ref("");
const save = useSaveAction();
const usable = Boolean(props.token) && !props.linkError;

async function submit() {
  const ok = await save.run(() =>
    auth.resetPassword({ newPassword: newPassword.value, token: props.token }),
  );
  if (ok) await router.visit("/login");
}
</script>

<template>
  <AuthPage v-if="!usable" title="this link has expired">
    <template #intro>request a new one with "forgot password?" on the sign-in page.</template>
    <ButtonLink href="/login" class="self-start">back to sign in</ButtonLink>
  </AuthPage>

  <AuthPage v-else title="choose a new password">
    <form class="flex flex-col gap-4" @submit.prevent="submit">
      <TextField
        id="new-password"
        v-model="newPassword"
        label="new password"
        type="password"
        required
        minlength="8"
        autocomplete="new-password"
      />

      <ErrorText :message="save.error.value" />
      <Button
        type="submit"
        variant="primary"
        class="w-full"
        focusable-when-disabled
        :disabled="save.saving.value"
      >
        {{ save.saving.value ? "..." : "set password" }}
      </Button>
    </form>
  </AuthPage>
</template>
