<script setup lang="ts">
import ButtonLink from "@/components/ui/ButtonLink.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import { useModKey } from "@/composables/useModKey";

const modKey = useModKey();
</script>

<template>
  <EmptyState icon="i-lucide:clapperboard" title="nothing tracked yet">
    press <kbd>{{ modKey }}K</kbd> to search a title and log your first watch, or bring your history
    from another tracker.
    <template #actions>
      <ButtonLink href="/import">
        <span class="i-lucide:download size-4" aria-hidden="true" />
        bring your history
      </ButtonLink>
    </template>
  </EmptyState>
</template>
