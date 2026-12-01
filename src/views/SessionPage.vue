<script setup lang="ts">
import NoteField from '@/ui/NoteField.vue';
import { useTemplateName } from '@/ui/useTemplateName';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonItem,
  IonModal,
  IonPage,
  IonTitle,
  IonToast,
  IonToolbar,
} from '@ionic/vue';
import { computed, nextTick, onUnmounted, ref, watch } from 'vue';
import { ArrowLeftRight, Pencil } from 'lucide-vue-next';
import { illustrationFor } from '@/data/catalog/exerciseImages';
import { useI18n } from 'vue-i18n';
import { crowdedFallback } from '@/domain/busyMachine';
import { upcomingOrder } from '@/domain/sessionEdit';
import type { CatalogExercise } from '@/data/catalog/catalog';
import type { Exercise, SetLog } from '@/domain/types';
import PlateCalculator from '@/ui/session/PlateCalculator.vue';
import RestTimer from '@/ui/session/RestTimer.vue';
import DiscomfortCard from '@/ui/session/DiscomfortCard.vue';
import SetEntry from '@/ui/session/SetEntry.vue';
import ReplaceCard from '@/ui/session/ReplaceCard.vue';
import { useSessionNotification } from '@/ui/session/useSessionNotification';
import { useLoadLabel } from '@/ui/session/useLoadLabel';
import { useRirText } from '@/ui/session/useRirText';
import ExercisePicker from '@/ui/ExercisePicker.vue';
import SessionSummary from '@/ui/session/SessionSummary.vue';
import SessionStart from '@/ui/session/SessionStart.vue';
import SessionOverview from '@/ui/session/SessionOverview.vue';
import SetEditModal from '@/ui/session/SetEditModal.vue';
import { useUnits } from '@/ui/useUnits';
import { updateSettings, useSettings } from '@/ui/useSettings';
import { startOfWeek } from '@/domain/dates';
import { restClock, restsTaken } from '@/domain/restTaken';
import type { DiscomfortResponse, DiscomfortZone } from '@/domain/advice';
import { useSession } from '@/ui/session/useSession';
import SessionCardio from '@/ui/cardio/SessionCardio.vue';
import GuidedWarmup from '@/ui/session/GuidedWarmup.vue';
import { todayIso } from '@/ui/today';
import { leaveAtOnce, riseIn } from '@/ui/motion';
import { celebrate } from '@/ui/decor/celebrate';
import { coachLine } from '@/ui/decor/mascotLines';
import MascotSays from '@/ui/decor/MascotSays.vue';

const { t, n, locale } = useI18n();
const rirText = useRirText();
/** Warm-up, reps in reserve, or a feeling other than a plain "set done". */
const setTag = (set: SetLog): string | undefined =>
  set.warmup
    ? t('session.warmupShort')
    : set.rir !== undefined
      ? rirText(set.rir)
      : set.difficulty === 'ok'
        ? undefined
        : t(`difficulty.${set.difficulty}`);
const templateLabel = useTemplateName();
const session = useSession();
useSessionNotification();
const { phase, template, active, step, warmup, restEndsAt, summary, crowded } = session;
const { previousExercise } = session;

/** Machine being left, and why: taken for now, or replaced for good. */
const switching = ref<{ id: string; mode: 'busy' | 'replace' }>();
const overviewOpen = ref(false);
const content = ref<{ $el: { scrollToTop: (duration?: number) => Promise<void> } }>();

/** Exercises of the session in order: done, current, then the ones to come. */
const progress = computed(() => {
  const queue = active.value?.plan.queue;
  if (!queue) return [];
  const current = step.value?.kind === 'exercise' ? step.value.exerciseId : undefined;
  // Taken machines right after the current one: that is when the session asks again.
  const ids = [...new Set([...queue.done, ...upcomingOrder(queue)])];
  return ids.map((id) => ({
    id,
    name: nameOf(id),
    status: (queue.done.includes(id) ? 'done' : id === current ? 'current' : 'next') as
      'done' | 'current' | 'next',
  }));
});
const currentIndex = computed(() => progress.value.findIndex((e) => e.status === 'current'));

/**
 * Between two machines, a screen says it clearly: the exercise just finished,
 * the next machine, and a button once there. Not inside a superset.
 */
const arrivedAt = ref<string>();
const nextMachine = computed(() => {
  const s = step.value;
  const queue = active.value?.plan.queue;
  if (s?.kind !== 'exercise' || !queue || queue.done.length === 0) return undefined;
  if (s.exerciseId === arrivedAt.value) return undefined;
  if (session.setsInSession(s.exerciseId).length > 0) return undefined;
  const partner = session.supersetPartner(s.exerciseId);
  if (partner && session.setsInSession(partner).length > 0) return undefined;
  const image = illustrationFor(s.exerciseId)?.images[0];
  return {
    id: s.exerciseId,
    finished: queue.done.at(-1),
    sets: session.plannedSets(s.exerciseId),
    loadKg: session.proposalFor(s.exerciseId)?.loadKg,
    ...(image ? { thumbnail: `${import.meta.env.BASE_URL}exercise-images/${image.file}` } : {}),
  };
});
// A session that starts (e.g. from the ready-made sessions, far down the page) starts at the top.
watch(phase, (now, before) => {
  if (now === 'active' && before !== 'active') void content.value?.$el.scrollToTop(0);
});
// Each new screen starts at the top: the next machine, then the machine once
// there ("Je suis sur la machine" is low on the screen, the sets start above).
const screen = computed(() =>
  step.value?.kind !== 'exercise'
    ? undefined
    : `${nextMachine.value ? 'next' : 'exercise'}:${step.value.exerciseId}`,
);
watch(screen, async (now, before) => {
  if (!now || !before || now === before) return;
  await nextTick();
  void content.value?.$el.scrollToTop(300);
});
/** What the step area shows: when it changes, the new step rises in. */
const stepScreen = ref<HTMLElement>();
const stepKey = computed(() => {
  if (session.guidedWarmupPending.value) return 'warmup';
  if (nextMachine.value) return `next:${nextMachine.value.id}`;
  const s = step.value;
  if (!s) return '';
  return 'exerciseId' in s ? `${s.kind}:${s.exerciseId}` : s.kind;
});
watch(stepKey, async (now, before) => {
  if (!before || now === before) return;
  await nextTick();
  riseIn(stepScreen.value);
});
// A set just saved: back to the top, where the rest timer starts, with a
// short confirmation, so the tap visibly did something.
const savedMessage = ref<string>();
watch(
  () => active.value?.sets.length ?? 0,
  async (now, before) => {
    if (now <= before) return;
    const last = active.value?.sets.at(-1);
    if (last) {
      // A warm-up set says so: the tap visibly did something, and it is not a work set.
      savedMessage.value = t(last.warmup ? 'session.savedWarmup' : 'session.saved', {
        set: `${nameOf(last.exerciseId)} — ${loadOf(last.exerciseId, last.loadKg)} × ${n(last.reps)}`,
      });
    }
    await nextTick();
    void content.value?.$el.scrollToTop(300);
  },
);
const pickingExercise = ref(false);
async function addExercise(id: string): Promise<void> {
  pickingExercise.value = false;
  await session.addExerciseNow(id);
}
const reportingDiscomfort = ref(false);
const { settings: appSettings } = useSettings();

const remainingExercises = computed(() => {
  const s = active.value;
  if (!s) return [];
  return [...s.plan.queue.pending, ...s.plan.queue.waiting.map((w) => w.exerciseId)]
    .map((id) => session.entryOf(id)?.exercise)
    .filter((e): e is CatalogExercise => !!e);
});
// The phone's day, not UTC: a session after midnight belongs to the new day.
const today = todayIso;
// Same discomfort reported again this week: the advice gets stronger.
const reportsThisWeek = computed(() => {
  const counts: Record<string, number> = {};
  for (const d of appSettings.value?.discomforts ?? []) {
    if (d.date >= startOfWeek(today())) counts[d.zone] = (counts[d.zone] ?? 0) + 1;
  }
  return counts;
});

async function onDiscomfort(response: DiscomfortResponse, zone: DiscomfortZone): Promise<void> {
  await session.removeExercises(
    response.stopSession ? remainingExercises.value.map((e) => e.id) : response.removeExerciseIds,
  );
  await updateSettings({
    discomforts: [...(appSettings.value?.discomforts ?? []), { date: today(), zone }].slice(-20),
  });
}
const platesLoad = ref<number>();

const nameOf = (id: string) => {
  const entry = session.entryOf(id);
  if (!entry) return id;
  return locale.value.startsWith('fr') ? entry.exercise.name : entry.exercise.nameEn;
};
const exerciseName = (e: Exercise) => nameOf(e.id);
const thumbnailOf = (id: string) => {
  const image = illustrationFor(id)?.images[0];
  return image ? `${import.meta.env.BASE_URL}exercise-images/${image.file}` : undefined;
};
const loadOf = useLoadLabel();
const cardLink = (id: string) => `/tabs/session/exercise/${encodeURIComponent(id)}`;
const { load: kg } = useUnits();

/** Minutes since the start, refreshed every 30 s: "where am I in my hour?". */
/** Time of the automatic closing, shown on the "all done" card. */
const autoFinishTime = computed(() => {
  const at = session.autoFinishDeadline.value;
  return at === undefined
    ? undefined
    : new Intl.DateTimeFormat(locale.value, { hour: '2-digit', minute: '2-digit' }).format(at);
});

const now = ref(Date.now());
const clock = setInterval(() => (now.value = Date.now()), 30_000);
onUnmounted(() => clearInterval(clock));
const elapsed = computed(() => {
  const startedAt = active.value?.plan.startedAt;
  return startedAt === undefined
    ? undefined
    : Math.max(0, Math.floor((now.value - startedAt) / 60_000));
});

/** Ends the session, then updates the challenges in the background: offline is fine. */
async function finishSession(): Promise<void> {
  await session.finish();
}
const currentId = computed(() =>
  step.value?.kind === 'exercise' ? step.value.exerciseId : undefined,
);

/** Both open the same sheet over the screen, where the user is looking. */
function onBusy(id = currentId.value): void {
  if (id) switching.value = { id, mode: 'busy' };
}
function openReplace(id: string): void {
  switching.value = { id, mode: 'replace' };
}
// The sheet is about one machine: once the session moved on, it has no reason to stay.
watch(currentId, () => (switching.value = undefined));

const fallback = computed(() => {
  const s = active.value;
  if (!s || !crowded.value) return [];
  const toReplace = [...s.plan.queue.pending, ...s.plan.queue.waiting.map((w) => w.exerciseId)]
    .map((id) => session.entryOf(id)?.exercise)
    .filter((e): e is CatalogExercise => !!e);
  return crowdedFallback(toReplace, session.favoriteExercises.value);
});

/** Shortcut under the last set: every set of this machine today goes to the right one. */
const wrongMachine = ref<string>();
async function moveToRightMachine(toId: string): Promise<void> {
  const fromId = wrongMachine.value;
  wrongMachine.value = undefined;
  const ids = (active.value?.sets ?? []).filter((s) => s.exerciseId === fromId).map((s) => s.id);
  await session.moveLoggedSets(ids, toId);
}

const loggedSets = computed(() =>
  (active.value?.sets ?? []).map((set) => ({
    ...set,
    label: `${nameOf(set.exerciseId)} — ${loadOf(set.exerciseId, set.loadKg)} × ${n(set.reps)}`,
  })),
);

const newestFirst = computed(() => [...loggedSets.value].reverse());
/** Rest really taken before each set, shown when chosen in Settings. */
const rests = computed(() =>
  appSettings.value?.showRest ? restsTaken(active.value?.sets ?? []) : new Map<string, number>(),
);

/** Set being corrected, and the last set logged (shown under the rest timer). */
const editing = ref<(typeof loggedSets.value)[number]>();
const lastLogged = computed(() => {
  const last = loggedSets.value.at(-1);
  return last && !last.warmup ? last : undefined;
});
/** During the rest, the mascot cheers: sets left here, last machine, a record… */
const coachMessage = computed(() => {
  const last = lastLogged.value;
  if (!last) return undefined;
  const line = coachLine({
    recordBeaten: Boolean(session.lastSetBeatRecord.value),
    setsLeftHere: Math.max(
      0,
      session.plannedSets(last.exerciseId) - session.workSetsInSession(last.exerciseId).length,
    ),
    machinesLeft: progress.value.filter((e) => e.status !== 'done' && e.id !== last.exerciseId)
      .length,
    setsDone: loggedSets.value.length,
  });
  if (line.key === 'setsLeft') return t('decor.coach.setsLeft', line.count);
  if (line.key === 'rest') return t(`decor.coach.rest${line.variant}`);
  return t(`decor.coach.${line.key}`);
});
// The mascot crosses the screen with a trophy: a record beaten, a session done.
watch(
  () => {
    const record = session.recordBeaten.value;
    return session.lastSetBeatRecord.value && record
      ? `${record.exerciseId}-${record.loadKg}-${record.reps}`
      : undefined;
  },
  (record) => {
    if (record) celebrate('record');
  },
);
// A session closed by itself (10 min after the last set) is not cheered: the user has left.
watch(phase, (now, before) => {
  if (now === 'finished' && before === 'active' && !session.summary.value?.autoFinished) {
    celebrate('session');
  }
});
// Smaller moments, so that the mascot does not only show at the end.
const workSetCount = computed(() => loggedSets.value.filter((set) => !set.warmup).length);
/** Sessions already cheered for their first set: an undo and redo cheers once. */
const firstSetCheered = new Set<string>();
watch(workSetCount, (now, before) => {
  const current = active.value;
  const last = current?.sets.at(-1);
  // Logged a moment ago, not a session read again when the app reopens.
  const justLogged = last?.doneAt !== undefined && Date.now() - last.doneAt < 10_000;
  if (before === 0 && now === 1 && current && justLogged && !firstSetCheered.has(current.id)) {
    firstSetCheered.add(current.id);
    celebrate('firstSet');
  }
});
/** Machines really done: passing machines is not half of the session done. */
const machinesDone = computed(
  () =>
    progress.value.filter((e) => e.status === 'done' && session.workSetsInSession(e.id).length > 0)
      .length,
);
watch(machinesDone, (now, before) => {
  const total = progress.value.length;
  const half = Math.ceil(total / 2);
  if (total >= 4 && before < half && now === half) celebrate('halfway');
});

async function logWarmup(): Promise<void> {
  const id = currentId.value;
  if (!id || !warmup.value) return;
  await session.logSet({
    exerciseId: id,
    loadKg: warmup.value.loadKg,
    reps: warmup.value.reps,
    difficulty: 'easy',
    warmup: true,
  });
}
</script>

<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>
          {{ t('tabs.session') }}
          <template v-if="active"> · {{ templateLabel(active.templateId) }}</template>
        </ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content ref="content" class="ion-padding">
      <p v-if="phase === 'loading' || session.catalogState.value.kind !== 'ready'" role="status">
        {{ t('catalog.loading') }}
      </p>
      <p v-else-if="phase === 'error'" role="alert">{{ session.errorMessage.value }}</p>

      <!-- Avant la séance -->
      <SessionStart v-else-if="phase === 'idle' && template" :template="template" />

      <!-- Pendant la séance -->
      <template v-else-if="phase === 'active' && active">
        <div
          v-if="session.lastSetBeatRecord.value && session.recordBeaten.value"
          :key="`${session.recordBeaten.value.exerciseId}-${session.recordBeaten.value.loadKg}-${session.recordBeaten.value.reps}`"
          class="record-banner"
          role="status"
        >
          <span class="trophy" aria-hidden="true">🏆</span>
          <span>
            <strong>{{ t('session.record.beaten') }}</strong>
            {{
              t('session.record.beatenDetail', {
                name: nameOf(session.recordBeaten.value.exerciseId),
                set: `${kg(session.recordBeaten.value.loadKg)} × ${n(session.recordBeaten.value.reps)}`,
              })
            }}
          </span>
        </div>
        <RestTimer
          v-if="restEndsAt"
          :ends-at="restEndsAt"
          :started-at="session.restStartedAt.value"
          @done="session.endRest()"
          @adjust="session.adjustRest($event)"
        />
        <MascotSays v-if="restEndsAt && coachMessage" :message="coachMessage" />
        <!-- During the rest, the timer and the next set come first: the rest folds away. -->
        <details v-if="restEndsAt && (lastLogged || previousExercise)" class="rest-more">
          <summary>
            <span v-if="lastLogged" role="status"
              >✓ {{ t('setEdit.last', { set: lastLogged.label }) }}</span
            >
            <span v-else>{{
              t('session.previous', { name: nameOf(previousExercise ?? '') })
            }}</span>
            <span class="more-hint">{{ t('session.restMore') }}</span>
          </summary>
          <div class="previous">
            <template v-if="lastLogged">
              <ion-button fill="outline" size="small" @click="editing = lastLogged">
                {{ t('setEdit.fix') }}
              </ion-button>
              <ion-button fill="outline" size="small" @click="wrongMachine = lastLogged.exerciseId">
                {{ t('setEdit.wrongMachine.title') }}
              </ion-button>
            </template>
            <template v-if="previousExercise">
              <ion-button
                fill="outline"
                size="small"
                :aria-label="t('session.goBack', { name: nameOf(previousExercise) })"
                @click="session.goBack()"
              >
                {{ t('session.goBackShort') }}
              </ion-button>
              <ion-button
                v-if="session.canAddSet(previousExercise)"
                fill="outline"
                size="small"
                :aria-label="t('session.extraSet.previous', { name: nameOf(previousExercise) })"
                @click="session.extraSet(previousExercise)"
              >
                {{ t('session.extraSet.short') }}
              </ion-button>
            </template>
          </div>
        </details>
        <template v-else>
          <div v-if="previousExercise" class="previous">
            <span class="previous-name">
              {{ t('session.previous', { name: nameOf(previousExercise) }) }}
            </span>
            <ion-button
              fill="outline"
              size="small"
              :aria-label="t('session.goBack', { name: nameOf(previousExercise) })"
              @click="session.goBack()"
            >
              {{ t('session.goBackShort') }}
            </ion-button>
            <ion-button
              v-if="session.canAddSet(previousExercise)"
              fill="outline"
              size="small"
              :aria-label="t('session.extraSet.previous', { name: nameOf(previousExercise) })"
              @click="session.extraSet(previousExercise)"
            >
              {{ t('session.extraSet.short') }}
            </ion-button>
          </div>
          <p v-if="lastLogged" :key="lastLogged.id" class="just-logged" role="status">
            ✓ {{ t('setEdit.last', { set: lastLogged.label }) }}
            <button type="button" class="link tr-hit" @click="editing = lastLogged">
              {{ t('setEdit.fix') }}
            </button>
            <button type="button" class="link tr-hit" @click="wrongMachine = lastLogged.exerciseId">
              {{ t('setEdit.wrongMachine.title') }}
            </button>
          </p>
        </template>
        <!-- Before the modals: Ionic moves their nodes out of the page, so Vue
             could not insert a block placed after them (insertBefore fails). -->
        <div v-if="crowded" class="banner" role="note">
          <p>{{ t('session.crowded') }}</p>
          <ion-button
            v-for="swap in fallback"
            :key="swap.with.id"
            size="small"
            fill="outline"
            color="dark"
            @click="session.replaceExercise(swap.replaces.id, swap.with.id)"
          >
            {{
              t('session.replace', {
                from: exerciseName(swap.replaces),
                to: exerciseName(swap.with),
              })
            }}
          </ion-button>
        </div>
        <ExercisePicker
          :open="wrongMachine !== undefined"
          :title="
            wrongMachine ? t('setEdit.wrongMachine.where', { name: nameOf(wrongMachine) }) : ''
          "
          :exclude="wrongMachine ? [wrongMachine] : []"
          :suggested="wrongMachine ? session.sameMovement(wrongMachine) : []"
          @pick="moveToRightMachine"
          @close="wrongMachine = undefined"
        />
        <SetEditModal
          :set="editing"
          :name="editing ? nameOf(editing.exerciseId) : ''"
          @close="editing = undefined"
        />

        <ion-modal
          :is-open="switching !== undefined"
          :initial-breakpoint="0.9"
          :breakpoints="[0, 0.9, 1]"
          @did-dismiss="switching = undefined"
        >
          <ion-content class="ion-padding">
            <ReplaceCard
              v-if="switching"
              :key="`${switching.id}-${switching.mode}`"
              :exercise-id="switching.id"
              :mode="switching.mode"
              @close="switching = undefined"
            />
          </ion-content>
        </ion-modal>
        <ion-toast
          :is-open="savedMessage !== undefined"
          :message="savedMessage"
          :duration="2000"
          position="top"
          color="success"
          @did-dismiss="savedMessage = undefined"
        />

        <DiscomfortCard
          v-if="reportingDiscomfort"
          :remaining="remainingExercises"
          :reports-this-week="reportsThisWeek"
          @apply="onDiscomfort"
          @close="reportingDiscomfort = false"
        />

        <button
          v-if="progress.length > 1"
          type="button"
          class="progress"
          :aria-label="t('session.overview.open')"
          @click="overviewOpen = true"
        >
          <span class="progress-title">
            {{
              currentIndex >= 0
                ? t('session.progress.title', {
                    current: currentIndex + 1,
                    total: progress.length,
                  })
                : t('session.progress.done', progress.filter((e) => e.status === 'done').length)
            }}
            <span v-if="elapsed !== undefined" class="elapsed">
              {{ t('session.progress.elapsed', { minutes: n(elapsed) }) }}
            </span>
          </span>
          <span class="segments" aria-hidden="true">
            <span v-for="e in progress" :key="e.id" class="segment" :class="e.status" />
          </span>
          <span class="see-all">{{ t('session.progress.seeAll') }} ›</span>
        </button>
        <SessionOverview :open="overviewOpen" :exercises="progress" @close="overviewOpen = false" />

        <SessionCardio place="top" />
        <!-- Each new step (next machine, sets, machine free?, end) rises in. -->
        <div ref="stepScreen">
          <!-- Recommended before the first machine, skippable at every step. -->
          <GuidedWarmup v-if="session.guidedWarmupPending.value" />
          <section
            v-else-if="nextMachine"
            class="next-machine"
            :aria-label="t('session.nextMachine.title')"
          >
            <p v-if="nextMachine.finished" class="finished" role="status">
              ✓ {{ t('session.nextMachine.finished', { name: nameOf(nextMachine.finished) }) }}
            </p>
            <p class="label">{{ t('session.nextMachine.title') }}</p>
            <router-link
              v-if="nextMachine.thumbnail"
              :to="cardLink(nextMachine.id)"
              class="thumb-link"
              :aria-label="t('session.seeMovementOf', { name: nameOf(nextMachine.id) })"
            >
              <img :src="nextMachine.thumbnail" alt="" class="next-thumb" />
            </router-link>
            <h2>{{ nameOf(nextMachine.id) }}</h2>
            <p class="plan-line">
              {{ t('session.nextMachine.plan', nextMachine.sets) }}
              <template v-if="nextMachine.loadKg !== undefined">
                · {{ kg(nextMachine.loadKg) }}
              </template>
            </p>
            <ion-button expand="block" size="large" @click="arrivedAt = nextMachine.id">
              {{ t('session.nextMachine.go') }}
            </ion-button>
            <ion-button expand="block" fill="clear" :router-link="cardLink(nextMachine.id)">
              {{ t('session.seeMovement') }}
            </ion-button>
            <div class="next-tools">
              <ion-button fill="outline" color="medium" @click="openReplace(nextMachine.id)">
                <ArrowLeftRight :size="18" aria-hidden="true" class="icon" />
                {{ t('session.replaceCard.open') }}
              </ion-button>
              <ion-button fill="outline" color="medium" @click="onBusy(nextMachine.id)">
                {{ t('session.busy') }}
              </ion-button>
            </div>
          </section>

          <template v-else-if="step?.kind === 'exercise'">
            <ion-card v-if="warmup" class="warmup">
              <ion-card-content>
                <p>
                  {{
                    warmup.total > 1
                      ? t('session.warmupStep', {
                          index: warmup.index,
                          total: warmup.total,
                          load: kg(warmup.loadKg),
                          reps: warmup.reps,
                        })
                      : t('session.warmup', { load: kg(warmup.loadKg), reps: warmup.reps })
                  }}
                </p>
                <div class="warmup-actions">
                  <ion-button size="small" @click="logWarmup">{{
                    t('session.warmupDone')
                  }}</ion-button>
                  <!-- Only this set: the ramp goes on with the next, lighter to heavier. -->
                  <ion-button
                    v-if="warmup.index < warmup.total"
                    size="small"
                    fill="outline"
                    color="medium"
                    @click="step?.kind === 'exercise' && session.skipWarmup(step.exerciseId, 'set')"
                  >
                    {{ t('session.warmupSkipSet') }}
                  </ion-button>
                  <ion-button
                    size="small"
                    fill="outline"
                    color="medium"
                    @click="step?.kind === 'exercise' && session.skipWarmup(step.exerciseId, 'all')"
                  >
                    {{ t('session.warmupSkip') }}
                  </ion-button>
                </div>
              </ion-card-content>
            </ion-card>
            <SetEntry
              :exercise-id="step.exerciseId"
              @busy="onBusy()"
              @replace="openReplace(step.exerciseId)"
              @plates="platesLoad = $event"
            />
            <ion-button fill="outline" color="warning" @click="reportingDiscomfort = true">
              {{ t('discomfort.open') }}
            </ion-button>
            <ion-button fill="clear" color="medium" @click="session.skipExercise(step.exerciseId)">
              {{ t('session.skip') }}
            </ion-button>
          </template>

          <ion-card v-else-if="step?.kind === 'askIfFree'">
            <ion-card-header>
              <ion-card-title>{{
                t('session.isFree', { name: nameOf(step.exerciseId) })
              }}</ion-card-title>
            </ion-card-header>
            <ion-card-content>
              <router-link
                :to="cardLink(step.exerciseId)"
                class="free-machine"
                :aria-label="t('session.seeMovementOf', { name: nameOf(step.exerciseId) })"
              >
                <img
                  v-if="thumbnailOf(step.exerciseId)"
                  :src="thumbnailOf(step.exerciseId)"
                  alt=""
                  class="alt-thumb"
                />
                <span>{{ t('session.seeMovement') }}</span>
              </router-link>
              <ion-button expand="block" @click="session.machineFree(step.exerciseId)">
                {{ t('session.free') }}
              </ion-button>
              <ion-button
                expand="block"
                fill="outline"
                @click="session.machineStillBusy(step.exerciseId)"
              >
                {{ t('session.stillBusy') }}
              </ion-button>
            </ion-card-content>
          </ion-card>

          <ion-card v-else-if="step?.kind === 'finished'">
            <ion-card-content>
              <p>{{ t('session.allDone') }}</p>
              <p v-if="step.carryOver.length > 0">
                {{ t('session.carryOver', { names: step.carryOver.map(nameOf).join(', ') }) }}
              </p>
              <p v-if="autoFinishTime" class="muted">
                {{ t('session.autoFinishAt', { time: autoFinishTime }) }}
              </p>
            </ion-card-content>
          </ion-card>
        </div>

        <SessionCardio place="bottom" />
        <ion-button expand="block" fill="outline" @click="pickingExercise = true">
          {{ t('session.addExercise') }}
        </ion-button>
        <ExercisePicker
          :open="pickingExercise"
          :title="t('session.addExercise')"
          :exclude="step?.kind === 'exercise' ? [step.exerciseId] : []"
          :focus="session.sessionMuscles.value"
          @pick="addExercise"
          @close="pickingExercise = false"
        />

        <section v-if="loggedSets.length > 0" class="logged">
          <h3>{{ t('session.logged') }}</h3>
          <!-- Newest first: the set to fix is usually the last one, at the top. -->
          <TransitionGroup tag="ol" reversed name="tr-list" @leave="leaveAtOnce">
            <li v-for="set in newestFirst" :key="set.id">
              <button
                type="button"
                class="logged-set"
                :aria-label="t('setEdit.open', { set: set.label })"
                @click="editing = set"
              >
                <span>
                  {{ set.label }}
                  <span class="muted">
                    <template v-if="setTag(set)">· {{ setTag(set) }}</template>
                    <template v-if="rests.has(set.id)">
                      · {{ t('session.restTaken', { time: restClock(rests.get(set.id)!) }) }}
                    </template>
                  </span>
                </span>
                <Pencil :size="16" aria-hidden="true" />
              </button>
            </li>
          </TransitionGroup>
          <ion-button fill="clear" size="small" @click="session.undoLastSet()">
            {{ t('session.undo') }}
          </ion-button>
        </section>

        <ion-item lines="none" class="note">
          <NoteField
            :value="active.note"
            :label="t('session.note')"
            :placeholder="t('session.notePlaceholder')"
            @save="session.saveNote($event)"
          />
        </ion-item>

        <ion-button
          expand="block"
          color="dark"
          fill="outline"
          class="finish"
          @click="finishSession"
        >
          {{ t('session.finish') }}
        </ion-button>
      </template>

      <!-- Récap -->
      <SessionSummary v-else-if="phase === 'finished' && summary" :summary="summary" />

      <ion-modal :is-open="platesLoad !== undefined" @did-dismiss="platesLoad = undefined">
        <ion-header>
          <ion-toolbar>
            <ion-title>{{ t('session.plates.title') }}</ion-title>
            <ion-button slot="end" fill="clear" @click="platesLoad = undefined">
              {{ t('session.plates.close') }}
            </ion-button>
          </ion-toolbar>
        </ion-header>
        <ion-content class="ion-padding">
          <PlateCalculator v-if="platesLoad !== undefined" :load-kg="platesLoad" />
        </ion-content>
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<style scoped>
.progress {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 48px;
  margin-block: 4px 12px;
  padding: 8px 12px;
  border: 0;
  border-radius: var(--app-radius-small);
  background: var(--ion-card-background);
  box-shadow: var(--app-shadow);
  color: inherit;
  font: inherit;
  text-align: start;
}
.progress-title {
  display: flex;
  flex-direction: column;
  font-weight: 700;
  white-space: nowrap;
}
.elapsed {
  color: var(--tr-text-muted);
  font-size: 0.8rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.segments {
  display: flex;
  gap: 4px;
}
.segment {
  flex: 1;
  height: 8px;
  border-radius: 4px;
  background: var(--ion-color-light);
}
.segment.done {
  background: var(--ion-color-success);
}
.segment.current {
  background: var(--ion-color-primary);
}
.see-all {
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--ion-color-primary);
  white-space: nowrap;
}
.next-machine {
  margin-block: 12px;
  padding: 16px;
  border-radius: 16px;
  border: 2px solid var(--ion-color-primary);
  text-align: center;
}
.next-machine .finished {
  margin: 0 0 12px;
  padding: 8px;
  border-radius: 8px;
  background: var(--ion-color-success);
  color: var(--ion-color-success-contrast);
  font-weight: 600;
}
.next-machine .label {
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-size: 0.8rem;
  color: var(--ion-color-primary);
}
.next-machine h2 {
  margin-block: 4px;
  font-size: 1.5rem;
}
.next-thumb {
  width: 160px;
  height: 160px;
  object-fit: contain;
  border-radius: 12px;
  background: #fff;
}
.next-tools {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 8px;
}
.next-tools ion-button {
  margin: 0;
  min-height: 48px;
}
.next-tools .icon {
  margin-inline-end: 6px;
}
.plan-line {
  margin-block: 0 12px;
  color: var(--ion-color-medium-shade);
}
.free-machine {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-block-end: 12px;
  color: var(--ion-color-primary);
  font-weight: 700;
  text-decoration: none;
}
@media (prefers-reduced-motion: reduce) {
  .just-logged {
    animation: none;
  }
}
@keyframes pop-in {
  from {
    opacity: 0;
    transform: translateY(-4px) scale(0.98);
  }
}
.just-logged {
  animation: pop-in 0.3s ease-out;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin: -4px 0 12px;
  font-size: 0.9rem;
  color: var(--ion-color-medium-shade);
}
.link {
  min-height: 36px;
  padding: 0 4px;
  border: 0;
  background: none;
  color: var(--ion-color-primary);
  font: inherit;
  font-weight: 700;
  text-decoration: underline;
}
.logged-set {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 44px;
  padding: 4px 8px;
  border: 0;
  border-radius: var(--app-radius-small);
  background: none;
  color: inherit;
  font: inherit;
  text-align: start;
}
.logged-set:hover,
.logged-set:focus-visible {
  background: var(--ion-color-light);
}
.previous {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 6px;
  margin-block: 0 10px;
  font-size: 0.85rem;
  color: var(--ion-color-medium-shade);
}
.record-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-block-end: 12px;
  padding: 12px 14px;
  border-radius: var(--app-radius);
  background: linear-gradient(
    135deg,
    rgba(var(--ion-color-warning-rgb), 0.35),
    rgba(var(--ion-color-warning-rgb), 0.12)
  );
  color: var(--ion-text-color);
  animation: record-pop 600ms cubic-bezier(0.2, 1.4, 0.4, 1);
}
.record-banner .trophy {
  font-size: 2rem;
  animation: trophy-shine 1.2s ease-out;
}
@keyframes record-pop {
  from {
    transform: scale(0.85);
    opacity: 0;
  }
}
@keyframes trophy-shine {
  0% {
    transform: rotate(-20deg) scale(0.6);
  }
  60% {
    transform: rotate(12deg) scale(1.25);
  }
  100% {
    transform: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .record-banner,
  .record-banner .trophy {
    animation: none;
  }
}
.warmup-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.rest-more {
  margin-block: 8px 10px;
  font-size: 0.9rem;
  color: var(--ion-color-medium-shade);
}
.rest-more summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  min-height: 44px;
  cursor: pointer;
}
.more-hint {
  color: var(--ion-color-primary);
}
.rest-more .previous {
  margin-block: 4px 0;
}
.previous-name {
  flex: 1 1 12em;
}
.previous ion-button {
  margin: 0;
  --padding-start: 10px;
  --padding-end: 10px;
}
.go-back {
  margin-inline-start: -8px;
  text-transform: none;
}
.muted {
  color: var(--ion-color-medium);
}
.banner {
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--ion-color-warning);
  color: var(--ion-color-warning-contrast);
}
.warmup {
  margin-inline: 0;
}
.logged h3 {
  margin-block: 20px 4px;
  font-size: 1rem;
}
.logged ol {
  padding-inline-start: 1.2em;
  margin-block: 0;
}
.finish {
  margin-block-start: 24px;
}
/* The drawing opens the machine card. */
.thumb-link {
  display: inline-block;
  flex: none;
  line-height: 0;
}
</style>
