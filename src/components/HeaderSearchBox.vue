<script setup lang="ts">
import { useRouter } from "@void/vue";
import PaletteKey from "@/components/ui/PaletteKey.vue";

// The field shows the query of the search page it drives; anywhere else it starts empty.
const router = useRouter();
const query = router.path === "/search" ? (router.query.get("q") ?? "") : "";
</script>

<template>
  <div role="search">
    <form method="GET" action="/search">
      <label for="header-search" class="sr-only">search titles</label>

      <div class="search-box group relative flex items-center">
        <span
          class="i-lucide:search absolute inset-is-3 size-4 text-fg-subtle pointer-events-none group-focus-within:text-accent transition-colors"
          aria-hidden="true"
        />

        <input
          id="header-search"
          :value="query"
          type="search"
          name="q"
          placeholder="search"
          class="field w-full min-w-25 appearance-none ps-9 pe-24 placeholder:text-fg-subtle [@media(hover:none)]:pe-9 max-sm:pe-9"
          aria-keyshortcuts="/"
          enterkeyhint="search"
          autocomplete="off"
        />

        <span
          class="search-hints absolute inset-ie-1.5 flex gap-1 pointer-events-none max-sm:hidden [@media(hover:none)]:hidden"
          aria-hidden="true"
        >
          <kbd class="search-kbd font-mono" data-kbd-hint>/</kbd>
          <PaletteKey class="search-kbd font-mono" data-kbd-hint />
        </span>

        <button
          type="button"
          class="search-clear absolute inset-ie-2 size-6 inline-flex items-center justify-center rounded text-fg-muted hover:text-fg focus-visible:(outline-none ring-2 ring-accent)"
          aria-label="clear search"
          tabindex="-1"
          data-press="clear-search"
        >
          <span class="i-lucide:circle-x size-4" aria-hidden="true" />
        </button>
        <button type="submit" class="sr-only">search</button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.search-box:has(input:placeholder-shown) .search-clear,
.search-box:not(:has(input:placeholder-shown)) .search-hints {
  display: none;
}

.search-kbd {
  position: relative;
  padding: 4px 6px;
  border-radius: 4px;
  border: 1px solid color-mix(in oklch, var(--fg) 10%, transparent);
  font-size: 0.75rem;
  line-height: 1;
  color: var(--fg-subtle);
}
</style>
