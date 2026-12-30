<script setup lang="ts">
import { computed } from "vue";
import type { Props } from "./index.server";
import CraftTiles from "@/components/crafts/CraftTiles.vue";
import PageSection from "@/components/ui/PageSection.vue";
import GuestFaces from "@/components/voices/GuestFaces.vue";
import SharedFilms from "@/components/voices/SharedFilms.vue";
import VoiceTiles from "@/components/voices/VoiceTiles.vue";
import OpinionReel from "@/islands/OpinionReel.vue";
import { Island } from "@/pages-runtime/Island";
import { CRAFTS_PATH } from "@/shared/crafts";

const props = defineProps<Props>();

const shows = computed(() => props.voices.filter((voice) => voice.kind === "show"));
const people = computed(() => props.voices.filter((voice) => voice.kind === "person"));
</script>

<template>
  <main class="flex-1">
    <h1 class="sr-only">explore</h1>
    <section v-if="opinions.length" class="reel" aria-label="what they say">
      <Island :of="OpinionReel" :opinions="opinions" />
    </section>

    <div class="container flex flex-col gap-16 py-10 sm:(gap-24 py-16)">
      <PageSection v-if="sharedFilms.length" class="later" title="films they all talk about">
        <SharedFilms :films="sharedFilms" />
      </PageSection>
      <PageSection v-if="shows.length" class="later" title="shows to follow">
        <VoiceTiles :voices="shows" />
      </PageSection>
      <PageSection v-if="guests.length" class="later faces" title="film-makers who came as guests">
        <GuestFaces :guests="guests" />
      </PageSection>
      <PageSection class="later" title="the people behind the picture">
        <template #aside>
          <a :href="CRAFTS_PATH" class="accent-link">all crafts</a>
        </template>
        <CraftTiles :crafts="crafts" />
      </PageSection>
      <PageSection v-if="people.length" class="later" title="lists by one person">
        <VoiceTiles :voices="people" />
      </PageSection>
    </div>
  </main>
</template>

<style scoped>
.reel {
  --reel-height: min(86svh, 52rem);

  container-type: inline-size;
}

/* Out of view a section costs no layout, and it keeps this height until it was seen once. */
.later {
  content-visibility: auto;
  contain-intrinsic-block-size: auto 60rem;
  /* Room for a focus ring, which the containment would cut. */
  overflow-clip-margin: 0.5rem;
}

.faces {
  contain-intrinsic-block-size: auto 14rem;
}

@media (width >= 48rem) {
  .later:not(.faces) {
    contain-intrinsic-block-size: auto 32rem;
  }
}
</style>
