<script setup lang="ts">
import { ArrowDown, ArrowUp, Minus, Plus, X } from 'lucide-vue-next';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { thumbnailOf } from '@/data/catalog/exerciseImages';
import type { MuscleId } from '@/domain/muscles';
import { adjustLine, DEFAULT_LINE, type SessionLine } from '@/domain/presets';
import ExercisePicker from '@/ui/ExercisePicker.vue';
import { useExerciseName } from '@/ui/useExerciseName';
import { useLineText } from '@/ui/useLineText';

/**
 * Exercises of a session written by the user, in order: move, remove, add,
 * and their own sets, reps and rests when they have some. Used by "my
 * sessions" and "my core circuit". The default slot goes under the list.
 */
withDefaults(defineProps<{ focus?: readonly MuscleId[] }>(), { focus: () => [] });
const exerciseIds = defineModel<string[]>('exerciseIds', { required: true });
const lines = defineModel<Record<string, SessionLine> | undefined>('lines', { required: true });

const { t } = useI18n();
const { nameOf } = useExerciseName();
const { lineText } = useLineText();
const picking = ref(false);

function move(index: number, delta: number): void {
  const list = [...exerciseIds.value];
  const [item] = list.splice(index, 1);
  if (item === undefined) return;
  list.splice(index + delta, 0, item);
  exerciseIds.value = list;
}
function remove(id: string): void {
  exerciseIds.value = exerciseIds.value.filter((e) => e !== id);
}
function add(id: string): void {
  picking.value = false;
  if (!exerciseIds.value.includes(id)) exerciseIds.value = [...exerciseIds.value, id];
  if (lines.value && !lines.value[id]) lines.value = { ...lines.value, [id]: DEFAULT_LINE };
}
function adjust(id: string, change: 'sets' | 'reps' | 'rest', delta: 1 | -1): void {
  const line = lines.value?.[id];
  if (line) lines.value = { ...lines.value, [id]: adjustLine(line, change, delta) };
}
</script>

<template>
  <ol class="list">
    <li v-for="(exerciseId, index) in exerciseIds" :key="exerciseId" class="row">
      <span class="number" aria-hidden="true">{{ index + 1 }}</span>
      <router-link
        :to="`/tabs/session/exercise/${encodeURIComponent(exerciseId)}`"
        class="thumb"
        :aria-label="t('session.seeMovementOf', { name: nameOf(exerciseId) })"
      >
        <img v-if="thumbnailOf(exerciseId)" :src="thumbnailOf(exerciseId)" alt="" />
      </router-link>
      <span class="name">
        {{ nameOf(exerciseId) }}
        <span v-if="lines?.[exerciseId]" class="line-summary">
          {{ lineText(lines[exerciseId]!) }}
        </span>
      </span>
      <span class="actions">
        <ion-button fill="clear" size="small" :disabled="index === 0" @click="move(index, -1)">
          <ArrowUp :size="18" aria-hidden="true" />
          <span class="visually-hidden">{{
            t('customSession.up', { name: nameOf(exerciseId) })
          }}</span>
        </ion-button>
        <ion-button
          fill="clear"
          size="small"
          :disabled="index === exerciseIds.length - 1"
          @click="move(index, 1)"
        >
          <ArrowDown :size="18" aria-hidden="true" />
          <span class="visually-hidden">{{
            t('customSession.down', { name: nameOf(exerciseId) })
          }}</span>
        </ion-button>
        <ion-button fill="clear" size="small" color="danger" @click="remove(exerciseId)">
          <X :size="18" aria-hidden="true" />
          <span class="visually-hidden">{{
            t('customSession.remove', { name: nameOf(exerciseId) })
          }}</span>
        </ion-button>
      </span>
      <div
        v-if="lines?.[exerciseId]"
        class="line-editor"
        role="group"
        :aria-label="t('customSession.lineOf', { name: nameOf(exerciseId) })"
      >
        <div v-for="change in ['sets', 'reps', 'rest'] as const" :key="change" class="adjust">
          <span class="adjust-label">{{ t(`customSession.adjust.${change}`) }}</span>
          <ion-button
            fill="outline"
            size="small"
            :aria-label="t(`customSession.adjust.${change}Less`, { name: nameOf(exerciseId) })"
            @click="adjust(exerciseId, change, -1)"
          >
            <Minus :size="16" aria-hidden="true" />
          </ion-button>
          <ion-button
            fill="outline"
            size="small"
            :aria-label="t(`customSession.adjust.${change}More`, { name: nameOf(exerciseId) })"
            @click="adjust(exerciseId, change, 1)"
          >
            <Plus :size="16" aria-hidden="true" />
          </ion-button>
        </div>
      </div>
    </li>
  </ol>
  <slot />
  <ion-button expand="block" fill="outline" @click="picking = true">
    <Plus :size="20" aria-hidden="true" /> {{ t('customSession.add') }}
  </ion-button>
  <ExercisePicker
    :open="picking"
    :title="t('customSession.add')"
    :exclude="exerciseIds"
    :focus="focus"
    @pick="add"
    @close="picking = false"
  />
</template>

<style scoped>
.list {
  margin: 0 0 12px;
  padding: 0;
  list-style: none;
  border-radius: var(--app-radius);
  background: var(--ion-card-background);
  box-shadow: var(--app-shadow);
}
.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  min-height: 64px;
  padding: 6px 4px 6px 12px;
}
.row + .row {
  border-block-start: 1px solid var(--ion-color-light);
}
.number {
  width: 1.4em;
  font-weight: 700;
  color: var(--ion-color-primary);
}
.thumb {
  flex: none;
  width: 44px;
  height: 44px;
  border-radius: 10px;
  background: #fff;
  overflow: hidden;
}
.thumb img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.name {
  flex: 1;
  min-width: 0;
  font-weight: 600;
}
.actions {
  display: flex;
  flex: none;
}
.line-summary {
  display: block;
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--tr-text-muted);
}
.line-editor {
  display: flex;
  flex-basis: 100%;
  flex-wrap: wrap;
  gap: 4px 12px;
  padding-inline-start: calc(1.4em + 10px);
}
.adjust {
  display: flex;
  align-items: center;
  gap: 2px;
}
.adjust-label {
  margin-inline-end: 4px;
  font-size: 0.8rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--tr-text-muted);
}
.adjust ion-button {
  margin: 0;
  min-width: 44px;
  min-height: 44px;
}
.actions ion-button {
  margin: 0;
  --padding-start: 6px;
  --padding-end: 6px;
}
</style>
