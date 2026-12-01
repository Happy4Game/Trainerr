<script setup lang="ts">
import { useDayFormat } from '@/ui/useDayFormat';

/** A day as a small square: "mar." over "5". Decoration: the list says the full date apart. */
defineProps<{ date: string }>();
const { format } = useDayFormat();
</script>

<template>
  <span class="date" aria-hidden="true">
    <span class="weekday">{{ format(date, { weekday: 'short' }) }}</span>
    <span class="number">{{ Number(date.slice(8)) }}</span>
  </span>
</template>

<style scoped>
.date {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 12px;
  line-height: 1.05;
}
.weekday {
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: capitalize;
}
.number {
  font-size: 1.15rem;
  font-weight: 800;
}
</style>
