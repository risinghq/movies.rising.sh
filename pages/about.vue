<script setup lang="ts">
import PageHeader from "@/components/ui/PageHeader.vue";
import PageSection from "@/components/ui/PageSection.vue";
</script>

<template>
  <main class="page-shell">
    <PageHeader title="about">track is a log of the movies and shows you watch.</PageHeader>

    <!-- TMDB's API terms require its logo and this notice in an "About" or
         "Credits" section. Trakt's app review required the Trakt notice. -->
    <PageSection title="credits">
      <div class="flex max-w-prose flex-col gap-4 text-sm leading-relaxed text-fg-muted">
        <a href="https://www.themoviedb.org" class="self-start rounded focus-ring">
          <img src="/tmdb.svg" alt="TMDB" width="137" height="18" />
        </a>
        <p>
          This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise
          approved by TMDB.
        </p>
        <p>
          Where to watch a title comes from
          <a
            href="https://www.justwatch.com"
            class="text-accent underline underline-offset-3 focus-ring"
            >JustWatch</a
          >, through TMDB.
        </p>
        <p>movies.rising.sh uses Trakt but is not endorsed or certified by Trakt.</p>
      </div>
    </PageSection>

    <a class="accent-link self-start" href="https://rising.sh/privacy/#movies">privacy policy</a>
  </main>
</template>
