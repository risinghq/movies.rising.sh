<script setup lang="ts">
import type { Opinion } from "@/read-models/opinions";
import type { VoiceTile } from "@/read-models/voice-tiles";
import ButtonLink from "@/components/ui/ButtonLink.vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import SectionTitle from "@/components/ui/SectionTitle.vue";
import OpinionReel from "@/islands/OpinionReel.vue";
import { Island } from "@/pages-runtime/Island";
import VoiceTiles from "@/components/voices/VoiceTiles.vue";
import { SIGN_UP_HREF } from "@/shared/next-path";

defineProps<{ opinions: readonly Opinion[]; voices: readonly VoiceTile[] }>();
</script>

<template>
  <main class="page-shell">
    <div class="flex flex-col items-start gap-5">
      <PageHeader title="track what you watch">
        log films and episodes, keep the history of everything you've seen, and find the next one
        through the shows and people who talk about them.
      </PageHeader>
      <ButtonLink :href="SIGN_UP_HREF" variant="primary">create an account</ButtonLink>
    </div>

    <section v-if="opinions.length" class="flex flex-col gap-4">
      <header class="flex items-baseline justify-between gap-4">
        <SectionTitle>what they say</SectionTitle>
        <a href="/explore" class="accent-link">explore all</a>
      </header>
      <div class="[container-type:inline-size] overflow-hidden rounded-xl">
        <Island :of="OpinionReel" :opinions="opinions" />
      </div>
    </section>

    <section v-if="voices.length" class="flex flex-col gap-4">
      <SectionTitle>shows and people</SectionTitle>
      <VoiceTiles :voices="voices" />
    </section>
  </main>
</template>
