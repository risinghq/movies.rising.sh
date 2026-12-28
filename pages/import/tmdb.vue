<script setup lang="ts">
import TmdbImport from "@/islands/TmdbImport.vue";
import { Island } from "@/pages-runtime/Island";
</script>

<template>
  <Island :of="TmdbImport" wake="load" />
</template>
