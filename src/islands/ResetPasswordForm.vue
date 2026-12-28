<script setup lang="ts">
import { ref } from "vue";
import { auth } from "@/auth-client";
import { Button } from "@risinghq/ui/vapor/button";
import AuthPage from "@/components/auth/AuthPage.vue";
import ErrorText from "@/components/ui/ErrorText.vue";
import TextField from "@/components/ui/TextField.vue";
import { useSaveAction } from "@/composables/useSaveAction";
import { leaveFor } from "@/shell/leave-for";

const props = defineProps<{ token: string }>();
const newPassword = ref("");
const save = useSaveAction();

async function submit() {
  const ok = await save.run(() =>
    auth.resetPassword({ newPassword: newPassword.value, token: props.token }),
  );
  if (ok) await leaveFor("/login");
}
</script>

<template>
  <AuthPage title="choose a new password">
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
