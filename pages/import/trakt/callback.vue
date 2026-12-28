<script setup lang="ts">
import TraktImport from "@/islands/TraktImport.vue";
import { Island } from "@/pages-runtime/Island";
</script>

<template>
  <Island :of="TraktImport" wake="load" />
</template>
