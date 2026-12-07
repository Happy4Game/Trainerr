<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import ExerciseRow from '@/ui/ExerciseRow.vue';
import { useExerciseName } from '@/ui/useExerciseName';
import { useLineText } from '@/ui/useLineText';
import { useCoreCircuit } from './useCoreCircuit';

/**
 * Once the machines are done, before "Finish": the core circuit of the day,
 * to do now or to leave for today. Never imposed.
 */
const { t } = useI18n();
const { nameOf } = useExerciseName();
const { lineText } = useLineText();
const { offer, start, skip } = useCoreCircuit();
</script>

<template>
  <section v-if="offer" class="core-offer stack" :aria-label="t('core.offer.label')">
    <h3>{{ t('core.offer.title', { minutes: offer.minutes }) }}</h3>
    <p class="planned">
      {{
        offer.circuit
          ? t('core.offer.planned', { circuit: offer.circuit, level: offer.level })
          : t('core.offer.own')
      }}
    </p>
    <ol class="plain-list">
      <li v-for="line in offer.lines" :key="line.exerciseId">
        <ExerciseRow
          :exercise-id="line.exerciseId"
          :name="nameOf(line.exerciseId)"
          :detail="lineText(line)"
          :to="`/tabs/session/exercise/${encodeURIComponent(line.exerciseId)}`"
        />
      </li>
    </ol>
    <ion-button expand="block" @click="start">{{ t('core.offer.start') }}</ion-button>
    <ion-button expand="block" fill="clear" @click="skip">{{ t('core.offer.skip') }}</ion-button>
  </section>
</template>

<style scoped>
.core-offer {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid var(--ion-color-step-150, rgb(128 128 128 / 20%));
}
.core-offer h3 {
  margin: 0;
  font-size: 1.05rem;
}
.planned {
  margin: 0;
  color: var(--ion-color-medium);
}
</style>
