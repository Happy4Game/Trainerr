<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { CORE_SOURCE_IDS, sourceById } from '@/data/content/sources';
import {
  CORE_CIRCUIT_IDS,
  MAX_CORE_LEVEL,
  circuitAtLevel,
  coreLinesFor,
  editableCircuit,
  savedCircuit,
  type CorePlacement,
} from '@/domain/coreProgram';
import type { SessionLine } from '@/domain/presets';
import ExerciseLinesEditor from '@/ui/ExerciseLinesEditor.vue';
import ExerciseRow from '@/ui/ExerciseRow.vue';
import SourceList from '@/ui/SourceList.vue';
import { useExerciseName } from '@/ui/useExerciseName';
import { useLineText } from '@/ui/useLineText';
import { useSettings } from '@/ui/useSettings';

/**
 * Core work: where it is offered (warm-up, end of the session), the planned
 * program and its level, or the user's own circuit, changed at any time.
 */
const { t } = useI18n();
const { settings, updateSettings } = useSettings();
const { nameOf } = useExerciseName();
const { lineText } = useLineText();

const PLACEMENTS: CorePlacement[] = ['both', 'before', 'after', 'off'];
const sources = CORE_SOURCE_IDS.map(sourceById).filter((s) => s !== undefined);

const routine = computed(() => settings.value?.coreRoutine);
const planned = computed(() => coreLinesFor({ ...routine.value, custom: [] }));
const level = computed(() => planned.value.level ?? 1);

/** The own circuit being written: a copy of the saved one, or of the next planned one. */
const editing = ref(false);
const saved = ref(false);
const exerciseIds = ref<string[]>([]);
const lines = ref<Record<string, SessionLine> | undefined>();
watch(
  () => routine.value?.custom,
  (custom) => {
    editing.value = custom !== undefined && custom.length > 0;
    if (!custom) return;
    ({ exerciseIds: exerciseIds.value, lines: lines.value } = editableCircuit(custom));
  },
  { immediate: true },
);

function customize(): void {
  saved.value = false;
  const start = coreLinesFor(routine.value, settings.value?.protectedZone).lines;
  ({ exerciseIds: exerciseIds.value, lines: lines.value } = editableCircuit(start));
  editing.value = true;
}

async function save(): Promise<void> {
  await updateSettings({
    coreRoutine: { ...routine.value, custom: savedCircuit(exerciseIds.value, lines.value ?? {}) },
  });
  saved.value = true;
}

/** Back to the planned program: the own circuit is dropped, the level kept. */
async function backToPlanned(): Promise<void> {
  const { custom: _dropped, ...rest } = routine.value ?? {};
  await updateSettings({ coreRoutine: rest });
  editing.value = false;
}
</script>

<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/settings" :text="t('common.back')" />
        </ion-buttons>
        <ion-title>{{ t('core.title') }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <p class="intro">{{ t('core.intro') }}</p>
      <details class="why">
        <summary>{{ t('core.why.title') }}</summary>
        <p>{{ t('core.why.order') }}</p>
        <p>{{ t('core.why.fat') }}</p>
        <SourceList :sources="sources" />
      </details>

      <ion-list v-if="settings" class="placement">
        <ion-item>
          <ion-select
            :label="t('core.placement.label')"
            :value="routine?.placement ?? 'both'"
            interface="action-sheet"
            @ion-change="
              updateSettings({ coreRoutine: { ...routine, placement: $event.detail.value } })
            "
          >
            <ion-select-option v-for="p in PLACEMENTS" :key="p" :value="p">
              {{ t(`core.placement.options.${p}`) }}
            </ion-select-option>
          </ion-select>
        </ion-item>
      </ion-list>

      <template v-if="!editing">
        <h2 class="section">{{ t('core.planned.title') }}</h2>
        <p>
          {{
            t('core.planned.next', {
              circuit: planned.circuit,
              level: level,
              max: MAX_CORE_LEVEL,
            })
          }}
        </p>
        <p class="hint">{{ t('core.planned.levels') }}</p>
        <section
          v-for="id in CORE_CIRCUIT_IDS"
          :key="id"
          class="circuit"
          :aria-label="t('core.planned.circuit', { circuit: id })"
        >
          <h3>
            {{ t('core.planned.circuit', { circuit: id }) }}
            <span class="hint">· {{ t(`core.planned.focus.${id}`) }}</span>
          </h3>
          <ol class="plain-list">
            <li v-for="line in circuitAtLevel(id, level)" :key="line.exerciseId">
              <ExerciseRow
                :exercise-id="line.exerciseId"
                :name="nameOf(line.exerciseId)"
                :detail="lineText(line)"
                :to="`/tabs/catalog/${encodeURIComponent(line.exerciseId)}`"
              />
            </li>
          </ol>
        </section>
        <ion-button expand="block" fill="outline" @click="customize">
          {{ t('core.customize') }}
        </ion-button>
      </template>

      <template v-else>
        <h2 class="section">{{ t('core.own.title') }}</h2>
        <p class="hint">{{ t('core.own.help') }}</p>
        <ExerciseLinesEditor
          v-model:exercise-ids="exerciseIds"
          v-model:lines="lines"
          :focus="['abs', 'obliques']"
        />
        <ion-button expand="block" :disabled="exerciseIds.length === 0" @click="save">
          {{ t('core.own.save') }}
        </ion-button>
        <p v-if="saved" class="hint" role="status">{{ t('core.own.saved') }}</p>
        <ion-button expand="block" fill="clear" @click="backToPlanned">
          {{ t('core.own.back') }}
        </ion-button>
      </template>
    </ion-content>
  </ion-page>
</template>

<style scoped>
.intro {
  margin-top: 0;
}
.why summary {
  padding-block: 12px;
  font-weight: 600;
}
.placement {
  margin-block: 12px;
}
.section {
  margin-block: 20px 8px;
  font-size: 1.1rem;
  font-weight: 700;
}
.circuit h3 {
  margin-block: 16px 4px;
  font-size: 1rem;
}
.hint {
  color: var(--tr-text-muted);
  font-weight: 500;
}
</style>
