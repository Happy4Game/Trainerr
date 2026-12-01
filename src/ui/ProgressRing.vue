<script setup lang="ts">
import { computed } from 'vue';

/** Time left as a ring that empties (`fraction` from 1 to 0), in the color of the text around it. */
const props = defineProps<{ fraction: number }>();
const RADIUS = 54;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const dash = computed(() => CIRCUMFERENCE * props.fraction);
</script>

<template>
  <svg class="ring" viewBox="0 0 120 120" aria-hidden="true">
    <circle class="track" cx="60" cy="60" :r="RADIUS" />
    <circle
      class="progress"
      cx="60"
      cy="60"
      :r="RADIUS"
      :stroke-dasharray="`${dash} ${CIRCUMFERENCE}`"
    />
  </svg>
</template>

<style scoped>
.ring {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}
.ring circle {
  fill: none;
  stroke-width: 9;
}
.track {
  stroke: currentcolor;
  opacity: 0.2;
}
.progress {
  stroke: currentcolor;
  stroke-linecap: round;
  transition: stroke-dasharray 0.25s linear;
}
</style>
