<script setup lang="ts">
import { Link } from "@void/vue";

defineProps<{ year: number }>();
</script>

<template>
  <section class="flex flex-col gap-6 border-b border-border pb-10">
    <div class="flex items-center gap-3 text-xs font-mono text-fg-muted">
      <span class="rounded-full border border-border bg-bg-subtle px-2.5 py-1">
        {{ year }} wrapped
      </span>
      <span>year to date</span>
    </div>

    <div class="flex flex-col gap-3 max-w-2xl">
      <h1 class="text-4xl sm:text-5xl font-mono font-bold">Your recap starts with one watch</h1>
      <p class="text-base text-fg-muted leading-relaxed">
        Log a movie or an episode from your library and this page will start tracking the people,
        genres, and time behind your year.
      </p>
    </div>

    <Link href="/" class="btn-primary self-start">
      <span class="i-lucide:library size-4" aria-hidden="true" />
      go to your library
    </Link>
  </section>
</template>
