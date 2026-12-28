<script setup lang="ts">
import type { Props } from "./login.server";
import LoginForm from "@/islands/LoginForm.vue";
import { Island } from "@/pages-runtime/Island";

defineProps<Props>();
</script>

<template>
  <Island :of="LoginForm" wake="load" :next="next" :is-new="isNew" />
</template>
