<script setup lang="ts">
import type { Source } from '@/data/content/sources';

/** The studies and references a screen follows, each opening in the browser. */
defineProps<{ sources: readonly Source[] }>();
</script>

<template>
  <ul>
    <li v-for="source in sources" :key="source.id">
      <a :href="source.url" target="_blank" rel="noopener">{{ source.label }}</a>
    </li>
  </ul>
</template>
