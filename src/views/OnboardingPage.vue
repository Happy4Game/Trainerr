<script setup lang="ts">
import { Check } from 'lucide-vue-next';
import {
  IonButton,
  IonContent,
  IonFooter,
  IonHeader,
  IonPage,
  IonProgressBar,
  IonTitle,
  IonToolbar,
  useIonRouter,
} from '@ionic/vue';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Backup } from '@/data/repositories/backupRepository';
import { DEFAULT_SETTINGS, type Settings } from '@/data/repositories/settingsRepository';
import type { PauseLength } from '@/domain/comeback';
import type { ProtectedZone } from '@/domain/muscles';
import type { SportId, WeeklySlot } from '@/domain/planning';
import type { Goal, SessionMinutes } from '@/domain/sessionBuilder';
import { supersetsSuggestedFor } from '@/domain/supersets';
import {
  frequencyPerMuscle,
  needsFrequencyNote,
  recommendModel,
  rotationFor,
  TRAINING_MODELS,
  type TrainingModelId,
} from '@/domain/trainingModels';
import AvailabilityGrid from '@/ui/AvailabilityGrid.vue';
import { useTemplateName } from '@/ui/useTemplateName';
import { askNotificationPermission, rescheduleNotifications } from '@/ui/notifications';
import { useSession } from '@/ui/session/useSession';
import { restoreProgress, savedProgress } from '@/ui/progressBackup';
import { updateSettings } from '@/ui/useSettings';
import { todayIso } from '@/ui/today';

const { t, n, locale } = useI18n();
const templateLabel = useTemplateName();
const router = useIonRouter();
const session = useSession();

// Questions 1 to 7, then the notifications screen.
const STEPS = 8;
const step = ref(0);

/** New phone: the progression Android brought back from the Google backup. */
const restorable = ref<Backup>();
onMounted(async () => (restorable.value = await savedProgress()));
async function restore(backup: Backup): Promise<void> {
  await restoreProgress(backup);
  window.location.reload();
}

const goal = ref<Goal>('hypertrophy');
const sessionsPerWeek = ref(4);
const level = ref<Settings['level']>('trained');
const pause = ref<PauseLength>('overThreeMonths');
const freeSlots = ref<WeeklySlot[]>([...DEFAULT_SETTINGS.freeSlots]);
const sessionMinutes = ref<SessionMinutes>(60);
const sport = ref<SportId | 'none'>('none');
const sportSlots = ref<WeeklySlot[]>([]);
const zone = ref<ProtectedZone | 'none'>('none');
/**
 * The type of sessions: the app's pick for the number of sessions, or the
 * user's own. Split or full body build as much muscle and strength at equal
 * volume (Ramos-Campo et al. 2024): the choice is a matter of taste.
 */
const PROGRAMS: readonly ('auto' | TrainingModelId)[] = [
  'auto',
  ...(Object.keys(TRAINING_MODELS) as TrainingModelId[]),
];
const program = ref<'auto' | TrainingModelId>('auto');
const model = computed(() =>
  program.value === 'auto' ? recommendModel(sessionsPerWeek.value) : program.value,
);
function programRange(id: TrainingModelId): string {
  const { min, max } = TRAINING_MODELS[id].sessionsPerWeek;
  return min === max
    ? t('onboarding.program.sessionsOne', { n: min })
    : t('onboarding.program.sessionsRange', { min, max });
}
// Already mid-cycle: the first session can be any of the program's.
const rotation = computed(() => rotationFor(model.value));
const firstSession = ref<string>();
watch(rotation, () => (firstSession.value = undefined));
const startsWith = computed(() => firstSession.value ?? rotation.value[0]?.id);

const GOALS: Goal[] = ['hypertrophy', 'maintenance', 'strength'];
const LEVELS: Settings['level'][] = ['beginner', 'trained', 'comeback'];
const PAUSES: PauseLength[] = ['underOneMonth', 'oneToThreeMonths', 'overThreeMonths'];
const DURATIONS: SessionMinutes[] = [30, 45, 60, 90];
const SPORTS: (SportId | 'none')[] = [
  'none',
  'cycling',
  'running',
  'football',
  'swimming',
  'combat',
  'other',
];
const ZONES: (ProtectedZone | 'none')[] = ['none', 'shoulders', 'knees', 'back'];

const canGoOn = computed(() => step.value !== 3 || freeSlots.value.length > 0);

/**
 * Screens with a single question go on by themselves once answered: no
 * "Suivant" to tap. A short pause lets the chosen answer show first.
 */
const AUTO_NEXT_MS = 250;
let autoNext: ReturnType<typeof setTimeout> | undefined;
function answered(): void {
  clearTimeout(autoNext);
  const from = step.value;
  autoNext = setTimeout(() => {
    if (step.value === from) step.value++;
  }, AUTO_NEXT_MS);
}
onUnmounted(() => clearTimeout(autoNext));
function pickGoal(g: Goal): void {
  goal.value = g;
  answered();
}
/** "Coming back" asks for the pause length on the same screen. */
function pickLevel(l: Settings['level']): void {
  level.value = l;
  if (l !== 'comeback') answered();
}
function pickPause(p: PauseLength): void {
  pause.value = p;
  answered();
}
function pickDuration(d: SessionMinutes): void {
  sessionMinutes.value = d;
  answered();
}
/** Another sport asks when it is played, on the same screen. */
function pickSport(s: SportId | 'none'): void {
  sport.value = s;
  if (s === 'none') answered();
}
function pickZone(z: ProtectedZone | 'none'): void {
  zone.value = z;
  answered();
}

function answers(): Partial<Settings> {
  return {
    goal: goal.value,
    sessionsPerWeek: sessionsPerWeek.value,
    model: model.value,
    level: level.value,
    ...(level.value === 'comeback'
      ? { comeback: { pause: pause.value, startedOn: todayIso() } }
      : {}),
    freeSlots: freeSlots.value,
    sessionMinutes: sessionMinutes.value,
    supersets: supersetsSuggestedFor(sessionMinutes.value),
    ...(sport.value !== 'none'
      ? { otherSport: { sport: sport.value, slots: sportSlots.value } }
      : {}),
    ...(zone.value !== 'none' ? { protectedZone: zone.value } : {}),
    ...(firstSession.value ? { nextChoice: { templateId: firstSession.value } } : {}),
  };
}

async function finish(withNotifications: boolean): Promise<void> {
  const granted = withNotifications ? await askNotificationPermission() : false;
  const saved = await updateSettings({
    ...answers(),
    notifications: { ...DEFAULT_SETTINGS.notifications, enabled: granted },
    programStart: todayIso(),
    onboarded: true,
  });
  await rescheduleNotifications(saved);
  await session.reload();
  router.replace('/tabs/today');
}

/** "Passer": hypertrophy, 4 sessions, 1 h, no other sport, straight to the catalog. */
async function skip(): Promise<void> {
  await updateSettings({ onboarded: true, programStart: todayIso() });
  await session.reload();
  await router.replace('/tabs/catalog');
}
</script>

<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ t('onboarding.title') }}</ion-title>
        <ion-button v-if="step < STEPS - 1" slot="end" fill="clear" @click="skip">
          {{ t('onboarding.skip') }}
        </ion-button>
      </ion-toolbar>
      <ion-progress-bar
        :value="(step + 1) / STEPS"
        :aria-label="t('onboarding.progress', { step: step + 1, total: STEPS })"
      />
    </ion-header>

    <ion-content class="ion-padding">
      <section v-if="step === 0">
        <div v-if="restorable" class="restore" role="region" :aria-label="t('googleBackup.found')">
          <h2>{{ t('googleBackup.found') }}</h2>
          <p>
            {{
              t('googleBackup.foundHelp', {
                date: new Date(restorable.exportedAt).toLocaleDateString(locale),
              })
            }}
          </p>
          <ion-button expand="block" @click="restore(restorable)">
            {{ t('googleBackup.restore') }}
          </ion-button>
          <ion-button expand="block" fill="clear" @click="restorable = undefined">
            {{ t('googleBackup.fresh') }}
          </ion-button>
        </div>
        <h1>{{ t('onboarding.goal.question') }}</h1>
        <div class="choices">
          <ion-button
            v-for="g in GOALS"
            :key="g"
            expand="block"
            :fill="goal === g ? 'solid' : 'outline'"
            :aria-pressed="goal === g"
            :class="{ selected: goal === g }"
            @click="pickGoal(g)"
          >
            <Check v-if="goal === g" :size="20" class="check" aria-hidden="true" />
            {{ t(`onboarding.goal.${g}`) }}
          </ion-button>
        </div>
      </section>

      <section v-else-if="step === 1">
        <h1>{{ t('onboarding.sessions.question') }}</h1>
        <div class="row">
          <ion-button
            v-for="count in [2, 3, 4, 5, 6]"
            :key="count"
            size="large"
            :fill="sessionsPerWeek === count ? 'solid' : 'outline'"
            :aria-pressed="sessionsPerWeek === count"
            :class="{ selected: sessionsPerWeek === count }"
            @click="sessionsPerWeek = count"
          >
            <Check v-if="sessionsPerWeek === count" :size="20" class="check" aria-hidden="true" />
            {{ count }}
          </ion-button>
        </div>
        <p class="hint">
          {{
            t('onboarding.sessions.model', {
              model: t(`models.${recommendModel(sessionsPerWeek)}`),
            })
          }}
        </p>
        <h2>{{ t('onboarding.program.question') }}</h2>
        <p class="hint">{{ t('onboarding.program.why') }}</p>
        <div class="programs" role="group" :aria-label="t('onboarding.program.question')">
          <button
            v-for="p in PROGRAMS"
            :key="p"
            type="button"
            class="program"
            :class="{ selected: program === p }"
            :aria-pressed="program === p"
            @click="program = p"
          >
            <strong>
              <Check v-if="program === p" :size="18" class="check" aria-hidden="true" />
              {{
                p === 'auto'
                  ? t('onboarding.program.auto', {
                      model: t(`models.${recommendModel(sessionsPerWeek)}`),
                    })
                  : t(`models.${p}`)
              }}
            </strong>
            <span>{{ p === 'auto' ? t('onboarding.program.autoHelp') : t(`modelInfo.${p}`) }}</span>
            <span v-if="p !== 'auto'" class="meta">
              {{ programRange(p) }} ·
              {{
                t('onboarding.program.frequency', {
                  n: n(frequencyPerMuscle(p, sessionsPerWeek), { maximumFractionDigits: 1 }),
                })
              }}
            </span>
          </button>
        </div>
        <p v-if="needsFrequencyNote(model, sessionsPerWeek)" class="warning" role="note">
          {{ t('planning.frequencyNote') }}
        </p>
        <h2>{{ t('onboarding.sessions.first') }}</h2>
        <p class="hint">{{ t('onboarding.sessions.firstHelp') }}</p>
        <div class="row">
          <ion-button
            v-for="r in rotation"
            :key="r.id"
            :fill="startsWith === r.id ? 'solid' : 'outline'"
            :aria-pressed="startsWith === r.id"
            :class="{ selected: startsWith === r.id }"
            class="session-choice"
            @click="firstSession = r.id"
          >
            <Check v-if="startsWith === r.id" :size="18" class="check" aria-hidden="true" />
            {{ templateLabel(r.id) }}
          </ion-button>
        </div>
      </section>

      <section v-else-if="step === 2">
        <h1>{{ t('onboarding.level.question') }}</h1>
        <div class="choices">
          <ion-button
            v-for="l in LEVELS"
            :key="l"
            expand="block"
            :fill="level === l ? 'solid' : 'outline'"
            :aria-pressed="level === l"
            :class="{ selected: level === l }"
            @click="pickLevel(l)"
          >
            <Check v-if="level === l" :size="20" class="check" aria-hidden="true" />
            {{ t(`onboarding.level.${l}`) }}
          </ion-button>
        </div>
        <template v-if="level === 'comeback'">
          <h2>{{ t('onboarding.level.pause') }}</h2>
          <div class="choices">
            <ion-button
              v-for="p in PAUSES"
              :key="p"
              expand="block"
              :fill="pause === p ? 'solid' : 'outline'"
              :aria-pressed="pause === p"
              :class="{ selected: pause === p }"
              @click="pickPause(p)"
            >
              <Check v-if="pause === p" :size="20" class="check" aria-hidden="true" />
              {{ t(`onboarding.pauses.${p}`) }}
            </ion-button>
          </div>
          <p class="hint">{{ t('onboarding.level.comebackHint') }}</p>
        </template>
      </section>

      <section v-else-if="step === 3">
        <h1>{{ t('onboarding.availability.question') }}</h1>
        <p class="hint">{{ t('onboarding.availability.hint') }}</p>
        <AvailabilityGrid v-model="freeSlots" :label="t('onboarding.availability.question')" />
      </section>

      <section v-else-if="step === 4">
        <h1>{{ t('onboarding.duration.question') }}</h1>
        <div class="choices">
          <ion-button
            v-for="d in DURATIONS"
            :key="d"
            expand="block"
            :fill="sessionMinutes === d ? 'solid' : 'outline'"
            :aria-pressed="sessionMinutes === d"
            :class="{ selected: sessionMinutes === d }"
            @click="pickDuration(d)"
          >
            <Check v-if="sessionMinutes === d" :size="20" class="check" aria-hidden="true" />
            {{ t(`onboarding.duration.${d}`) }}
          </ion-button>
        </div>
      </section>

      <section v-else-if="step === 5">
        <h1>{{ t('onboarding.sport.question') }}</h1>
        <div class="choices">
          <ion-button
            v-for="s in SPORTS"
            :key="s"
            expand="block"
            :fill="sport === s ? 'solid' : 'outline'"
            :aria-pressed="sport === s"
            :class="{ selected: sport === s }"
            @click="pickSport(s)"
          >
            <Check v-if="sport === s" :size="20" class="check" aria-hidden="true" />
            {{ t(`sports.${s}`) }}
          </ion-button>
        </div>
        <template v-if="sport !== 'none'">
          <h2>{{ t('onboarding.sport.when') }}</h2>
          <AvailabilityGrid v-model="sportSlots" :label="t('onboarding.sport.when')" />
        </template>
      </section>

      <section v-else-if="step === 6">
        <h1>{{ t('onboarding.zone.question') }}</h1>
        <div class="choices">
          <ion-button
            v-for="z in ZONES"
            :key="z"
            expand="block"
            :fill="zone === z ? 'solid' : 'outline'"
            :aria-pressed="zone === z"
            :class="{ selected: zone === z }"
            @click="pickZone(z)"
          >
            <Check v-if="zone === z" :size="20" class="check" aria-hidden="true" />
            {{ t(`zones.${z}`) }}
          </ion-button>
        </div>
      </section>

      <section v-else>
        <h1>{{ t('onboarding.notifications.question') }}</h1>
        <p>{{ t('onboarding.notifications.why') }}</p>
        <p class="hint">{{ t('onboarding.notifications.privacy') }}</p>
        <ion-button expand="block" size="large" @click="finish(true)">
          {{ t('onboarding.notifications.accept') }}
        </ion-button>
        <ion-button expand="block" fill="outline" @click="finish(false)">
          {{ t('onboarding.notifications.later') }}
        </ion-button>
        <p class="hint ai">{{ t('onboarding.aiNote') }}</p>
      </section>
    </ion-content>

    <ion-footer v-if="step < STEPS - 1">
      <ion-toolbar>
        <ion-button v-if="step > 0" slot="start" fill="clear" @click="step--">
          {{ t('onboarding.back') }}
        </ion-button>
        <ion-button slot="end" size="large" :disabled="!canGoOn" @click="step++">
          {{ t('onboarding.next') }}
        </ion-button>
      </ion-toolbar>
    </ion-footer>
  </ion-page>
</template>

<style scoped>
.restore {
  margin-block-end: 24px;
  padding: 12px;
  border-radius: var(--tr-radius-m);
  background: var(--tr-surface-2);
}
h1 {
  margin-block: 8px 16px;
  font-size: 1.8rem;
  font-weight: 800;
  line-height: 1.2;
}
h2 {
  margin-block-start: 24px;
  font-size: 1.15rem;
  font-weight: 700;
}
/* Choices as wide cards: white, thin border; the chosen one in the action colour. */
.choices ion-button {
  --background: var(--ion-card-background);
  --border-width: 1.5px;
  --border-color: var(--ion-color-light-shade);
  --color: var(--ion-text-color, #000);
  min-height: 60px;
  margin-block: 8px;
  font-size: 1.05rem;
}
/* A class, not [aria-pressed]: Ionic moves aria attributes into the button. */
.choices ion-button.selected,
.row ion-button.selected {
  --background: var(--ion-color-primary);
  --border-color: var(--ion-color-primary);
  --color: var(--ion-color-primary-contrast);
  --box-shadow: 0 0 0 3px var(--ion-background-color), 0 0 0 6px var(--ion-color-primary);
  transform: scale(1.02);
  font-weight: 800;
}
.choices ion-button,
.row ion-button {
  transition:
    transform 0.12s ease,
    background-color 0.12s ease;
}
.check {
  margin-inline-end: 8px;
}
.row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.row ion-button {
  min-width: 60px;
  min-height: 56px;
  font-size: 1.2rem;
}
.row ion-button.session-choice {
  min-width: 0;
  min-height: 48px;
  font-size: 0.95rem;
}
.hint {
  color: var(--ion-color-medium-shade);
}
.programs {
  display: grid;
  gap: 8px;
}
.program {
  display: grid;
  gap: 2px;
  padding: 12px 14px;
  border: 1.5px solid var(--ion-color-light-shade);
  border-radius: var(--tr-radius-m);
  background: var(--ion-card-background);
  color: var(--ion-text-color, #000);
  font: inherit;
  text-align: start;
}
.program strong {
  display: flex;
  align-items: center;
}
.program span {
  font-size: 0.9rem;
}
.program .meta {
  color: var(--ion-color-medium-shade);
  font-size: 0.8rem;
}
.program.selected {
  border-color: var(--ion-color-primary);
  background: var(--ion-color-primary);
  color: var(--ion-color-primary-contrast);
}
.program.selected .meta {
  color: inherit;
  opacity: 0.85;
}
.warning {
  color: var(--ion-color-warning-shade);
  font-size: 0.9rem;
}
.ai {
  margin-block-start: 24px;
  font-size: 0.85rem;
}
ion-footer ion-toolbar {
  --padding-start: 12px;
  --padding-end: 12px;
  --padding-top: 8px;
  --padding-bottom: 8px;
}
ion-footer ion-button[slot='end'] {
  min-width: 140px;
  min-height: 52px;
  font-size: 1.05rem;
}
</style>
