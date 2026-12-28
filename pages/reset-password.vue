<script setup lang="ts">
import type { Props } from "./reset-password.server";
import AuthPage from "@/components/auth/AuthPage.vue";
import ButtonLink from "@/components/ui/ButtonLink.vue";
import ResetPasswordForm from "@/islands/ResetPasswordForm.vue";
import { Island } from "@/pages-runtime/Island";

defineProps<Props>();
</script>

<template>
  <AuthPage v-if="linkError || !token" title="this link has expired">
    <template #intro>request a new one with "forgot password?" on the sign-in page.</template>
    <ButtonLink href="/login" class="self-start">back to sign in</ButtonLink>
  </AuthPage>

  <Island v-else :of="ResetPasswordForm" wake="load" :token="token" />
</template>
