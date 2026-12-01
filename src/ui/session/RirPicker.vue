<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { useRirText } from './useRirText';

/** Reps in reserve of a set: 0 to 4+, or nothing. A second tap on the chosen one clears it. */
const rir = defineModel<number | undefined>({ required: true });
const { t } = useI18n();
const rirText = useRirText();
const RIR_VALUES = [0, 1, 2, 3, 4] as const;
</script>

<template>
  <fieldset class="rir">
    <legend>{{ t('session.rir.label') }}</legend>
    <ion-chip
      v-for="value in RIR_VALUES"
      :key="value"
      :outline="rir !== value"
      v-bind="rir === value ? { color: 'primary' } : {}"
      role="radio"
      :aria-checked="rir === value"
      :aria-label="rirText(value)"
      @click="rir = rir === value ? undefined : value"
    >
      <ion-label>{{ value === 4 ? '4+' : value }}</ion-label>
    </ion-chip>
  </fieldset>
</template>

<style scoped>
.rir {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  margin: 0;
  padding: 0;
  border: 0;
}
.rir legend {
  margin-bottom: 4px;
  font-weight: 600;
}
.rir ion-chip {
  min-width: 48px;
  min-height: 48px;
  justify-content: center;
}
</style>
