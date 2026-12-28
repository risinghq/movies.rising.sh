<script setup lang="ts">
import type { Props } from "./welcome.server";
import WelcomeForm from "@/islands/WelcomeForm.vue";
import { Island } from "@/pages-runtime/Island";

defineProps<Props>();
</script>

<template>
  <Island :of="WelcomeForm" wake="load" :suggestion="suggestion" :next="next" />
</template>
