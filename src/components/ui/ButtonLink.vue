<script setup lang="ts">
// The kit's button as a link inside the site. The kit's own LinkButton is a
// plain <a>, which loads the whole page again.
import "@risinghq/ui/theme/components.css";
import { Link } from "@void/vue";

defineProps<{ href: string; variant?: "primary" }>();
</script>

<template>
  <Link :href="href" data-slot="button" :data-variant="variant"><slot /></Link>
</template>
