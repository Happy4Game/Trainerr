<script setup lang="ts">
import { useExerciseName } from '@/ui/useExerciseName';
import { useIonRouter } from '@ionic/vue';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { CustomSession } from '@/data/repositories/settingsRepository';
import { newId } from '@/data/repositories/sessionRepository';
import ExerciseLinesEditor from '@/ui/ExerciseLinesEditor.vue';
import { orderIssues, recommendedOrder } from '@/domain/exerciseOrder';
import type { SessionLine } from '@/domain/presets';
import type { CatalogExercise } from '@/data/catalog/catalog';
import { useSession } from '@/ui/session/useSession';
import { updateSettings, useSettings } from '@/ui/useSettings';

/** Creates ("new") or edits a session made by the user. */
const props = defineProps<{ id: string }>();

const { t } = useI18n();
const { settings } = useSettings();
const session = useSession();
const router = useIonRouter();

const existing = computed(() =>
  props.id === 'new' ? undefined : settings.value?.customSessions?.find((c) => c.id === props.id),
);
const name = ref('');
const exerciseIds = ref<string[]>([]);
/** Own sets, reps and rests: a copied ready-made session has them, a new session does not. */
const lines = ref<Record<string, SessionLine> | undefined>();
const confirmingDelete = ref(false);
watch(
  existing,
  (custom) => {
    if (!custom) return;
    name.value = custom.name;
    exerciseIds.value = [...custom.exerciseIds];
    lines.value = custom.lines ? { ...custom.lines } : undefined;
  },
  { immediate: true },
);

const { nameOf } = useExerciseName();
/** An isolation placed before the compound of its muscle: said, and fixable in one tap. */
const chosen = computed(() =>
  exerciseIds.value
    .map((id) => session.entryOf(id)?.exercise)
    .filter((e): e is CatalogExercise => e !== undefined),
);
const issues = computed(() => orderIssues(chosen.value));
function fixOrder(): void {
  // Exercises missing from the catalog (an old machine…) stay, at the end: only known ones move.
  const known = new Set(chosen.value.map((e) => e.id));
  exerciseIds.value = [
    ...recommendedOrder(chosen.value).map((e) => e.id),
    ...exerciseIds.value.filter((id) => !known.has(id)),
  ];
}
const canSave = computed(() => name.value.trim() !== '' && exerciseIds.value.length > 0);

async function save(): Promise<void> {
  if (!canSave.value) return;
  const all = settings.value?.customSessions ?? [];
  const saved: CustomSession = {
    id: existing.value?.id ?? newId(),
    name: name.value.trim(),
    exerciseIds: exerciseIds.value,
    ...(lines.value
      ? {
          lines: Object.fromEntries(
            exerciseIds.value.flatMap((id) => {
              const line = lines.value?.[id];
              return line ? [[id, line]] : [];
            }),
          ),
        }
      : {}),
  };
  await updateSettings({
    customSessions: existing.value
      ? all.map((c) => (c.id === saved.id ? saved : c))
      : [...all, saved],
  });
  router.navigate('/tabs/session', 'back', 'pop');
}

async function remove(): Promise<void> {
  await updateSettings({
    customSessions: (settings.value?.customSessions ?? []).filter((c) => c.id !== props.id),
  });
  router.navigate('/tabs/session', 'back', 'pop');
}
</script>

<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/session" :text="t('common.back')" />
        </ion-buttons>
        <ion-title>{{
          existing ? t('customSession.editTitle') : t('customSession.newTitle')
        }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-input
        v-model="name"
        fill="outline"
        :label="t('customSession.name')"
        label-placement="stacked"
        :placeholder="t('customSession.namePlaceholder')"
        :maxlength="40"
      />

      <h2 class="section">{{ t('customSession.exercises', exerciseIds.length) }}</h2>
      <p v-if="exerciseIds.length === 0" class="empty">{{ t('customSession.empty') }}</p>
      <ExerciseLinesEditor v-model:exercise-ids="exerciseIds" v-model:lines="lines">
        <div v-if="issues.length > 0" class="order-warning" role="note">
          <p v-for="issue in issues" :key="issue.isolationId">
            {{
              t('customSession.orderIssue', {
                isolation: nameOf(issue.isolationId),
                compound: nameOf(issue.compoundId),
                muscle: t(`muscles.${issue.muscle}`),
              })
            }}
          </p>
          <ion-button size="small" @click="fixOrder">{{ t('customSession.fixOrder') }}</ion-button>
          <router-link to="/tabs/session/presets">{{ t('presets.principle.title') }}</router-link>
        </div>
      </ExerciseLinesEditor>

      <ion-button expand="block" size="large" class="save" :disabled="!canSave" @click="save">
        {{ t('customSession.save') }}
      </ion-button>
      <template v-if="existing">
        <ion-button
          v-if="!confirmingDelete"
          expand="block"
          fill="clear"
          color="danger"
          @click="confirmingDelete = true"
        >
          {{ t('customSession.delete') }}
        </ion-button>
        <div v-else class="confirm" role="alertdialog" :aria-label="t('customSession.delete')">
          <p>{{ t('customSession.deleteConfirm') }}</p>
          <ion-button expand="block" color="danger" @click="remove">
            {{ t('customSession.deleteYes') }}
          </ion-button>
        </div>
      </template>
    </ion-content>
  </ion-page>
</template>

<style scoped>
.order-warning {
  margin-block: 8px;
  padding: 10px 12px;
  border-radius: var(--app-radius-small);
  background: var(--ion-color-warning);
  color: var(--ion-color-warning-contrast);
}
.order-warning p {
  margin: 0 0 6px;
}
.order-warning a {
  margin-inline-start: 8px;
  color: inherit;
}
.section {
  margin-block: 20px 8px;
  font-size: 1.1rem;
  font-weight: 700;
}
.empty {
  color: var(--ion-color-medium-shade);
}
.save {
  margin-block-start: 20px;
}
.confirm {
  padding: 12px;
  border: 1px solid var(--ion-color-danger);
  border-radius: var(--app-radius-small);
}
</style>
