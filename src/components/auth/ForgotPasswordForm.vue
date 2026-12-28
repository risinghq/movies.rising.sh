<script setup lang="ts">
import { ref } from "vue";
import { auth } from "@/auth-client";
import { Button } from "@risinghq/ui/vapor/button";
import ErrorText from "@/components/ui/ErrorText.vue";
import TextField from "@/components/ui/TextField.vue";
import { useSaveAction } from "@/composables/useSaveAction";
import AuthPage from "./AuthPage.vue";

defineEmits<{ back: [] }>();

const email = ref("");
const request = useSaveAction();

function submit() {
  void request.run(() =>
    auth.requestPasswordReset({ email: email.value, redirectTo: "/reset-password" }),
  );
}
</script>

<template>
  <AuthPage title="reset your password">
    <template #intro>we email you a link to choose a new password.</template>

    <p v-if="request.saved.value" class="font-mono text-sm leading-relaxed text-fg" role="status">
      if an account uses that email, a reset link is on its way. it works for 1 hour.
    </p>

    <form v-else class="flex flex-col gap-4" @submit.prevent="submit">
      <TextField
        id="reset-email"
        v-model="email"
        label="email"
        type="email"
        required
        placeholder="you@example.com"
        autocomplete="email"
      />

      <ErrorText :message="request.error.value" />
      <Button
        type="submit"
        variant="primary"
        class="w-full"
        focusable-when-disabled
        :disabled="request.saving.value"
      >
        {{ request.saving.value ? "..." : "request reset link" }}
      </Button>
    </form>

    <button
      type="button"
      class="min-h-11 self-center rounded font-mono text-xs quiet-link"
      @click="$emit('back')"
    >
      back to sign in
    </button>
  </AuthPage>
</template>
