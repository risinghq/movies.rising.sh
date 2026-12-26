<script setup lang="ts">
import { Link } from "@void/vue";
import type { Opinion } from "@/read-models/opinions";
import type { VoiceRow } from "@/read-models/voice-rows";
import PageHeader from "@/components/ui/PageHeader.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import OpinionList from "@/components/voices/OpinionList.vue";
import VoiceRows from "@/components/voices/VoiceRows.vue";
import { SIGN_UP_HREF } from "@/shared/next-path";

defineProps<{ opinions: readonly Opinion[]; voices: readonly VoiceRow[] }>();
</script>

<template>
  <main class="container flex flex-1 flex-col gap-10 pt-6 pb-10 sm:gap-14 sm:pt-14 sm:pb-16">
    <div class="flex flex-col items-start gap-5">
      <PageHeader title="track what you watch">
        log films and episodes, keep the history of everything you've seen, and find the next one
        through the shows and people who talk about them.
      </PageHeader>
      <Link :href="SIGN_UP_HREF" class="btn-primary">create an account</Link>
    </div>

    <section v-if="opinions.length" class="flex flex-col gap-4">
      <header class="flex items-baseline justify-between gap-4">
        <SectionTitle>what they say</SectionTitle>
        <Link href="/explore" class="accent-link">explore all</Link>
      </header>
      <OpinionList :opinions="opinions" />
    </section>

    <section v-if="voices.length" class="flex flex-col gap-4">
      <SectionTitle>shows and people</SectionTitle>
      <VoiceRows :voices="voices" />
    </section>
  </main>
</template>
