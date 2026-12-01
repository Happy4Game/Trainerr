<script setup lang="ts">
/** A setting turned on or off: its name, a line of help under it, the switch. */
defineProps<{ checked: boolean; label: string; help?: string }>();
const emit = defineEmits<{ change: [on: boolean] }>();
</script>

<template>
  <ion-item>
    <ion-toggle :checked="checked" @ion-change="emit('change', $event.detail.checked)">
      <ion-label class="ion-text-wrap">
        {{ label }}
        <p v-if="help">{{ help }}</p>
      </ion-label>
    </ion-toggle>
  </ion-item>
</template>
