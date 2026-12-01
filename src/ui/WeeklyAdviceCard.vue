<script setup lang="ts">
import { IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle } from '@ionic/vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { sourceById } from '@/data/content/sources';
import { TIPS } from '@/data/content/tips';
import { ADVICE_SOURCES, weeklyAdvice, type WeeklyAdvice } from '@/domain/weeklyAdvice';
import { useSession } from '@/ui/session/useSession';
import { useSettings } from '@/ui/useSettings';
import { todayIso } from '@/ui/today';

/** One piece of advice a week, written in advance with its sources: no AI, nothing sent. */
const { t, locale } = useI18n();
const { settings } = useSettings();
const session = useSession();

const SOURCED_TIPS = TIPS.filter((tip) => tip.status === 'sourced');

const advice = computed(() =>
  settings.value
    ? weeklyAdvice({
        sessions: session.history.value,
        today: todayIso(),
        sessionsPerWeek: settings.value.sessionsPerWeek,
        tipIds: SOURCED_TIPS.map((tip) => tip.id),
      })
    : undefined,
);

const exerciseName = (id: string) => {
  const e = session.entryOf(id)?.exercise;
  return e ? (locale.value.startsWith('fr') ? e.name : e.nameEn) : id;
};

/** Title, text and sources of the advice: a rule of the app, or a "Bien débuter" card. */
function describe(a: WeeklyAdvice) {
  if (a.kind === 'tip') {
    return {
      title: t(`tips.items.${a.tipId}.title`),
      body: t(`tips.items.${a.tipId}.body`),
      sources: SOURCED_TIPS.find((tip) => tip.id === a.tipId)?.sourceIds ?? [],
    };
  }
  const params = a.kind === 'stalled' ? { exercise: exerciseName(a.exerciseId), ...a } : a;
  return {
    title: t(`weeklyAdvice.${a.kind}.title`, params),
    body: t(`weeklyAdvice.${a.kind}.body`, params),
    sources: ADVICE_SOURCES[a.kind],
  };
}

const text = computed(() => (advice.value ? describe(advice.value) : undefined));
</script>

<template>
  <ion-card v-if="text">
    <ion-card-header>
      <ion-card-subtitle>{{ t('weeklyAdvice.title') }}</ion-card-subtitle>
      <ion-card-title>{{ text.title }}</ion-card-title>
    </ion-card-header>
    <ion-card-content>
      <p>{{ text.body }}</p>
      <p v-if="text.sources.length > 0" class="source">
        {{ t('tips.source') }}
        <template v-for="(id, index) in text.sources" :key="id">
          <span v-if="index > 0">, </span>
          <a :href="sourceById(id)?.url" target="_blank" rel="noopener">{{
            sourceById(id)?.label
          }}</a>
        </template>
      </p>
      <router-link to="/tabs/settings/tips">{{ t('weeklyAdvice.more') }}</router-link>
    </ion-card-content>
  </ion-card>
</template>

<style scoped>
.source {
  margin-block: 8px;
  font-size: 0.8rem;
  color: var(--ion-color-medium);
}
</style>
