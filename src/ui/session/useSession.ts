import { sessionMinutes, volumeGainPercent, workload } from '@/domain/sessionPreview';
import { computed, ref, watch } from 'vue';
import { openAppDatabase } from '@/data/appDatabase';
import { restoredRest, saveRest } from './restClock';
import { savedActivity, saveActivity } from './activityClock';
import { todayIso } from '@/ui/today';
import { autoFinishAt, lastActivity } from '@/domain/autoFinish';
import {
  asCoreLine,
  circuitMinutes,
  coreLeft,
  placementHas,
  routineAfterSession,
} from '@/domain/coreProgram';
import type { SqlDatabase } from '@/data/sqlite/database';
import type { CatalogExercise } from '@/data/catalog/catalog';
import type { CatalogEntry } from '@/data/repositories/catalogRepository';
import {
  abandonSession,
  addPastSession as addPastSessionRow,
  addSet,
  deleteSet,
  moveSets,
  updateSet,
  finishSession,
  getActiveSession,
  listDoneSessions,
  savePlan,
  setSessionNote,
  startSession,
  type ActiveSession,
  type SessionPlan,
} from '@/data/repositories/sessionRepository';
import { cardioMinutesOf } from '@/data/repositories/cardioRepository';
import { useCardio } from './useCardio';
import {
  listReferences,
  setReference,
  type ReferenceLoad,
} from '@/data/repositories/referenceRepository';
import { CUSTOM_PREFIX, getSettings, type Settings } from '@/data/repositories/settingsRepository';
import { loadSettings, updateSettings, useSettings } from '@/ui/useSettings';
import {
  addExercise,
  appendExercise,
  alternativesFor,
  completeExercise,
  endSession,
  isCrowded,
  markBusy,
  nextStep,
  previousExercise as previousInQueue,
  reopenPrevious,
  startNow,
  startQueue,
  stillBusy,
  type Alternative,
} from '@/domain/busyMachine';
import { defaultStepsFor, withAddOns } from '@/domain/loadSteps';
import { dueTemplate } from '@/domain/planning';
import {
  capForTiredDay,
  nextSetProposal,
  REST_SECONDS,
  repRangeFor,
  startingProposal,
} from '@/domain/progression';
import {
  buildSession,
  stableSession,
  withCarryOver,
  exercisesPerSession,
  readyMadeSession,
  withExtraSet,
  MAX_SETS,
  setsPerExercise,
} from '@/domain/sessionBuilder';
import {
  afterSupersetSet,
  proposeSupersets,
  supersetPairs,
  type SessionBlock,
} from '@/domain/supersets';
import { rotationFor, type SessionTemplate } from '@/domain/trainingModels';
import type { Exercise, SessionLog, SetLog } from '@/domain/types';
import { rampPosition, warmupRamp } from '@/domain/warmup';
import { myLoad, type MyLoad } from '@/domain/myLoad';
import { cycleWeek, setsForWeek } from '@/domain/cycles';
import { earnedBadges, newRecords, type BadgeCode, type NewRecord } from '@/domain/achievements';
import {
  beatsRecord,
  countsForRecords,
  neglectedMuscles,
  personalRecords,
  weeksOnPace,
  type PersonalRecord,
} from '@/domain/stats';
import type { MuscleId } from '@/domain/muscles';
import { addBadges } from '@/data/repositories/badgeRepository';
import { rescheduleNotifications } from '@/ui/notifications';
import { isPopular } from '@/data/catalog/curated';
import { illustrationFor } from '@/data/catalog/exerciseImages';
import { useCatalog } from '@/ui/useCatalog';
import { PRESET_PREFIX, resolvePreset } from '@/domain/presets';
import { firstTimeEstimateKg } from '@/domain/firstLoad';
import { averageRest } from '@/domain/restTaken';
import {
  afterMovingSets,
  applySwaps,
  moveUpcoming,
  removeFromQueue,
  replaceInQueue,
  replacementsFor,
  withoutSet,
} from '@/domain/sessionEdit';
import { presetSession } from '@/data/content/presetSessions';
import { oneAtATime } from '@/ui/oneAtATime';
import {
  assistedScale,
  bodyWeightOn,
  DEFAULT_ASSISTANCE_STEPS,
  DEFAULT_BODY_WEIGHT_KG,
  firstAssistedRealKg,
  withRealLoads,
  type AssistedScale,
} from '@/domain/assisted';
import {
  addMeasurement,
  listMeasurements,
  type BodyMeasurement,
} from '@/data/repositories/bodyRepository';

export interface Proposal {
  readonly loadKg: number;
  readonly targetReps: number;
  /** Why this load: shown to the user in plain words. */
  readonly reason: string;
  readonly reminders: readonly string[];
}

type Phase = 'loading' | 'idle' | 'active' | 'finished' | 'error';

const phase = ref<Phase>('loading');
const errorMessage = ref('');
const settings = ref<Settings>();
const history = ref<(SessionLog & { plan: Partial<SessionPlan>; note?: string })[]>([]);
const references = ref<ReferenceLoad[]>([]);
/** Weighings of the Body tab: assisted exercises need the body weight. */
const weighings = ref<BodyMeasurement[]>([]);
const active = ref<ActiveSession>();
const restEndsAt = ref<number>();
/** When the rest started: the timer shows its full length (with the ±15 s/+30 s). */
const restStartedAt = ref<number>();
watch(restEndsAt, (endsAt) => {
  if (endsAt === undefined) restStartedAt.value = undefined;
  saveRest(active.value?.id, endsAt, restStartedAt.value);
});
/**
 * Last action of the user in the session in progress, for the automatic
 * closing (see autoFinish.ts). Any change of the session counts: set, note,
 * exercise added or moved… Reloaded from the phone, it keeps its real time.
 */
const lastActivityAt = ref<number>();
function touch(at: number = Date.now()): void {
  lastActivityAt.value = at;
  saveActivity(active.value?.id, at);
}
watch(
  active,
  (now) => {
    if (!now) {
      lastActivityAt.value = undefined;
      saveActivity(undefined, 0);
    } else if (phase.value === 'loading') {
      // Read again from the database (launch, gym changed…): not an action.
      lastActivityAt.value = lastActivity(
        savedActivity(now.id),
        now.sets.map((s) => s.doneAt),
        now.plan.startedAt,
      );
    } else touch();
  },
  // Synchronous: the reload is told apart from an action by the phase at that moment.
  { flush: 'sync' },
);
/** Record just beaten, for the celebration on the screen (cleared at the next set). */
const recordBeaten = ref<{ exerciseId: string; loadKg: number; reps: number }>();
/** What the end-of-session screen shows. */
export interface SessionSummary {
  /** Session type, for the title of the shared card. */
  templateId: string;
  sets: number;
  workloadKg: number;
  carryOver: readonly string[];
  /** Closed by itself, ten minutes after the last action. */
  autoFinished?: boolean;
  records: readonly NewRecord[];
  backToLevel: readonly string[];
  badges: readonly BadgeCode[];
  weeksOnPace: number;
  /** Machines used today that are not in "my machines" yet (ready-made session…). */
  newMachines: readonly string[];
  /** Length of the session, when known. */
  minutes?: number;
  /** Volume gained since the last session of the same type, in percent. */
  volumeGain?: number;
  /** Minutes of cardio done with the session. */
  cardioMinutes?: number;
  /** Mean rest really taken between two sets, in seconds, when known. */
  averageRest?: number;
}
const summary = ref<SessionSummary>();

const { entries, state: catalogState, toggleFavorite } = useCatalog();

/** Reactive: the computeds below follow the day change (src/ui/today.ts). */
const today = todayIso;

const byId = computed(() => new Map(entries.value.map((e) => [e.exercise.id, e])));
const favorites = computed(() => entries.value.filter((e) => e.favorite));
const entryOf = (id: string): CatalogEntry | undefined => byId.value.get(id);
/** Plates of the machine (or the defaults), with the add-on weights clipped on top. */
const stepsOf = (entry: CatalogEntry) =>
  withAddOns(
    entry.loadSteps.length > 0
      ? entry.loadSteps
      : entry.exercise.assisted
        ? DEFAULT_ASSISTANCE_STEPS
        : defaultStepsFor(entry.exercise.equipment),
    entry.setup.addOnsKg,
  );

/** Body weight today, from the last weighing; undefined until the user enters it. */
const bodyWeight = computed(() => bodyWeightOn(today(), weighings.value));

/**
 * Assisted machine: the rules run on the real load (body weight − help), with
 * today's weight, then give back the help to set. Undefined for other machines.
 */
function scaleOf(entry: CatalogEntry): AssistedScale | undefined {
  return entry.exercise.assisted
    ? assistedScale(stepsOf(entry), bodyWeight.value ?? DEFAULT_BODY_WEIGHT_KG)
    : undefined;
}
const toRealSet = <S extends SetLog>(scale: AssistedScale | undefined, set: S): S =>
  scale ? { ...set, loadKg: scale.toReal(set.loadKg) } : set;

/** Real load lifted for a load logged: the load itself, or body weight − help. */
function realLoadFor(exerciseId: string, loadKg: number): number {
  const entry = entryOf(exerciseId);
  const scale = entry && scaleOf(entry);
  return scale ? scale.toReal(loadKg) : loadKg;
}

/** The history with real loads on assisted sets, for charts and records. */
const realHistory = computed(() =>
  withRealLoads(
    history.value,
    (id) => entryOf(id)?.exercise.assisted === true,
    (date) => bodyWeightOn(date, weighings.value) ?? DEFAULT_BODY_WEIGHT_KG,
  ),
);

/** Records of each exercise before today, on the real load. */
const records = computed(() => personalRecords(realHistory.value));

/** Record to beat on an exercise: the best of past sessions and of today. */
/**
 * The record to beat: the past one, raised by every set of today's session.
 * Read from the sets themselves, so that a superset (A, B, A…) never hails a
 * lighter set of A as a new record once B was logged in between.
 */
function recordFor(exerciseId: string): PersonalRecord | undefined {
  const past = records.value.get(exerciseId);
  if (!past) return past;
  let best = past.bestLoad;
  for (const set of active.value?.sets ?? []) {
    if (set.exerciseId !== exerciseId || !countsForRecords(set)) continue;
    const loadKg = realLoadFor(exerciseId, set.loadKg);
    if (loadKg > best.loadKg || (loadKg === best.loadKg && set.reps > best.reps)) {
      best = { loadKg, reps: set.reps, date: best.date };
    }
  }
  return best === past.bestLoad ? past : { ...past, bestLoad: best };
}

/** Last session of the rotation done (custom sessions are left out). */
const lastDone = computed(() => {
  if (!settings.value) return undefined;
  const rotation = rotationFor(settings.value.model);
  return [...history.value].reverse().find((s) => rotation.some((t) => t.id === s.templateId));
});
const lastDoneTemplateId = computed(() => lastDone.value?.templateId);

/** Template of the next session: the user's pick, or the rotation after the last session done. */
const template = computed<SessionTemplate | undefined>(() => {
  if (!settings.value) return undefined;
  return dueTemplate(rotationFor(settings.value.model), lastDone.value, settings.value.nextChoice);
});

/**
 * Muscles of the next session short of 10 sets over the last 7 days: the
 * session picks the exercises that catch them up, so that every muscle gets
 * its turn over the week.
 */
const neglected = computed<MuscleId[]>(() => {
  if (!template.value) return [];
  const exercises = new Map(entries.value.map((e) => [e.exercise.id, e.exercise]));
  return neglectedMuscles(history.value, exercises, today(), template.value.muscles);
});
/** Options shared by every proposed session: the spared zone, the muscles to catch up. */
const builderOptions = () => ({
  ...(settings.value?.protectedZone ? { protectedZone: settings.value.protectedZone } : {}),
  neglected: neglected.value,
});
/** The machines chosen instead of others from the preview, in their place. */
const withSwaps = <E extends Exercise>(list: readonly E[]): E[] =>
  applySwaps(list, settings.value?.swaps ?? {}, (id) => entryOf(id)?.exercise as E | undefined);

/** Last full session of the type of the next one (an express one is shorter). */
const lastSame = computed(() =>
  [...history.value].reverse().find((s) => s.templateId === template.value?.id && !s.plan.express),
);
/** The session of that type last time, before swaps: the saved order, else its plan. */
const previousOrder = computed<Exercise[]>(() => {
  const id = template.value?.id;
  const saved = id ? settings.value?.sessionOrders?.[id] : undefined;
  const ids =
    saved ??
    (lastSame.value?.plan.exercises ?? []).map((e) => swappedFrom(e.exerciseId) ?? e.exerciseId);
  return ids.map((exerciseId) => entryOf(exerciseId)?.exercise).filter((e) => e !== undefined);
});
const sessionInput = () => ({
  template: template.value as SessionTemplate,
  favorites: favorites.value.map((e) => e.exercise),
  count: exercisesPerSession(settings.value?.sessionMinutes ?? 60),
  ...builderOptions(),
});
/** The session built anew from today's machines and the muscles behind this week. */
const rebuilt = computed<Exercise[]>(() =>
  settings.value && template.value ? buildSession(sessionInput()) : [],
);
/** Next session before swaps: the same as last time, so that loads stay comparable. */
const basePreview = computed<Exercise[]>(() =>
  settings.value && template.value
    ? stableSession({ ...sessionInput(), previous: previousOrder.value })
    : [],
);
/** A rebuilt session would change exercises: offered, never imposed. */
const canRebuild = computed(() => {
  const kept = new Set(basePreview.value.map((e) => e.id));
  return (
    previousOrder.value.length > 0 &&
    (rebuilt.value.length !== kept.size || rebuilt.value.some((e) => !kept.has(e.id)))
  );
});

/** Exercises proposed for the next session, from the favorite machines. */
const preview = computed<Exercise[]>(() => {
  if (!settings.value || !template.value) return [];
  const built = withSwaps(basePreview.value);
  // Machines that stayed taken last time come back.
  const carried = (lastSame.value?.plan.carryOver ?? [])
    .map((id) => entryOf(id)?.exercise)
    .filter((e): e is CatalogExercise => !!e && !built.some((b) => b.id === e.id));
  return withCarryOver(carried, built, exercisesPerSession(settings.value.sessionMinutes));
});

/** Keeps the order of the session of the day for the next one of its type. */
async function keepOrder(templateId: string, exerciseIds: readonly string[]): Promise<void> {
  const sessionOrders = { ...settings.value?.sessionOrders, [templateId]: [...exerciseIds] };
  settings.value = await updateSettings({ sessionOrders });
}

/** "Recalculate": the session built from today's machines becomes the one kept. */
async function rebuildSession(): Promise<void> {
  if (!template.value) return;
  await keepOrder(
    template.value.id,
    rebuilt.value.map((e) => e.id),
  );
}

function historyFor(exerciseId: string): SetLog[][] {
  return history.value
    .map((s) => s.sets.filter((set) => set.exerciseId === exerciseId))
    .filter((sets) => sets.length > 0);
}

function setsInSession(exerciseId: string): SetLog[] {
  return active.value?.sets.filter((s) => s.exerciseId === exerciseId) ?? [];
}
function workSetsInSession(exerciseId: string): SetLog[] {
  return setsInSession(exerciseId).filter((s) => !s.warmup);
}

/** Day of the last session with this exercise. */
function lastTimeDate(exerciseId: string): string | undefined {
  return history.value.filter((s) => s.sets.some((set) => set.exerciseId === exerciseId)).at(-1)
    ?.date;
}

/** Work sets of the last finished session with this exercise ("last time"). */
function lastTimeSets(exerciseId: string): SetLog[] {
  return (historyFor(exerciseId).at(-1) ?? []).filter((s) => !s.warmup);
}

/**
 * The last finished sessions with this exercise, newest first (at most
 * `count`): their day and their work sets, to see the trend over two times.
 */
function lastTimes(exerciseId: string, count = 2): { date: string; sets: SetLog[] }[] {
  return history.value
    .filter((s) => s.sets.some((set) => set.exerciseId === exerciseId))
    .slice(-count)
    .reverse()
    .map((s) => ({
      date: s.date,
      sets: s.sets.filter((set) => set.exerciseId === exerciseId && !set.warmup),
    }));
}

/**
 * What the next set is compared with: the previous set of today, or the set
 * with the same number last time.
 */
function previousFor(exerciseId: string): SetLog | undefined {
  const today = workSetsInSession(exerciseId);
  if (today.length > 0) return today.at(-1);
  return lastTimeSets(exerciseId)[0];
}

/** Settings shared with the Settings screen: a range changed there applies at once. */
const sharedSettings = useSettings().settings;

/**
 * Rep range of an exercise today: the user's own for this machine, else the
 * ready-made session's, else the user's own for every exercise, else the
 * exercise default.
 */
function rangeOf(entry: CatalogEntry) {
  return (
    sharedSettings.value?.machineRepRanges?.[entry.exercise.id] ??
    active.value?.plan.exercises.find((e) => e.exerciseId === entry.exercise.id)?.repRange ??
    repRangeFor(entry.exercise, sharedSettings.value?.repRange)
  );
}

/** Load and reps to pre-fill for the next set of an exercise. */
function proposalFor(exerciseId: string): Proposal | undefined {
  const entry = entryOf(exerciseId);
  if (!entry) return undefined;
  const range = rangeOf(entry);
  const scale = scaleOf(entry);
  const steps = scale?.realSteps ?? stepsOf(entry);
  // Back from the real load to what is set on the machine.
  const toMachine = (loadKg: number) => (scale ? scale.toAssistance(loadKg) : loadKg);
  const last = workSetsInSession(exerciseId).at(-1);
  if (last) {
    const p = nextSetProposal({ set: toRealSet(scale, last), range, steps, isLastSet: false });
    const loadKg = toMachine(p.loadKg);
    return {
      // Not in shape: no increase from the second set on either.
      loadKg: tired() ? noHigherThanLastTime(exerciseId, loadKg) : loadKg,
      targetReps: p.targetReps,
      reason: p.reason,
      reminders: p.reminders,
    };
  }
  const reference = references.value.find((r) => r.exerciseId === exerciseId);
  const referenceKg = reference && (scale ? scale.toReal(reference.loadKg) : reference.loadKg);
  const comeback = settings.value?.comeback;
  const start = startingProposal({
    history: historyFor(exerciseId).map((sets) => sets.map((set) => toRealSet(scale, set))),
    range,
    steps,
    ...(comeback && referenceKg !== undefined
      ? { comeback: { referenceKg, pause: comeback.pause } }
      : {}),
    ...(!comeback && reference && referenceKg !== undefined
      ? { usual: { loadKg: referenceKg, reps: reference.reps } }
      : {}),
    firstTimeKg: firstTimeEstimateKg(entry.exercise, bodyWeight.value ?? DEFAULT_BODY_WEIGHT_KG),
  });
  // A test set on a help machine: about half the body weight, not the full help.
  const startKg =
    scale && start.kind === 'testSet'
      ? firstAssistedRealKg(scale, bodyWeight.value ?? DEFAULT_BODY_WEIGHT_KG)
      : start.loadKg;
  return {
    loadKg: tired() ? noHigherThanLastTime(exerciseId, toMachine(startKg)) : toMachine(startKg),
    targetReps: start.targetReps,
    reason: start.kind,
    reminders: [],
  };
}

const tired = () => active.value?.plan.tired ?? tiredToday.value;

/** Not in shape: last time's load at most (on a help machine, at least last time's help). */
function noHigherThanLastTime(exerciseId: string, loadKg: number): number {
  return capForTiredDay({
    loadKg,
    lastTimeLoadsKg: lastTimeSets(exerciseId).map((s) => s.loadKg),
    assisted: Boolean(entryOf(exerciseId)?.exercise.assisted),
  });
}

/**
 * "Not in shape today", chosen before starting: all the planned sets, but no
 * load increase. Training anyway, without digging a hole.
 */
const tiredToday = ref(false);
/** One set less per exercise: a light week of the cycle only. */
const lighter = () => cycle.value.light;

function plannedSets(exerciseId: string): number {
  return (
    active.value?.plan.exercises.find((e) => e.exerciseId === exerciseId)?.sets ??
    // Before the session: what start() will plan, one set less in a light week.
    setsForWeek(setsPerExercise(settings.value?.goal ?? 'hypertrophy'), lighter())
  );
}

const step = computed(() => (active.value ? nextStep(active.value.plan.queue) : undefined));
/** When the session closes by itself: ten minutes without news once all is done. */
const autoFinishDeadline = computed(() => {
  const session = active.value;
  if (!session) return undefined;
  const cardio = session.plan.cardio;
  const cardioWaiting =
    cardio?.position === 'after' &&
    !cardio.skipped &&
    useCardio().ofSession(session.id).length === 0;
  // The core circuit left at the end delays the closing by its length, never forever.
  const coreIds = session.plan.core?.exerciseIds ?? [];
  const core = coreLeft(session.plan.queue, coreIds);
  const coreLines = core
    ? session.plan.exercises.filter((e) => core.includes(e.exerciseId)).map(asCoreLine)
    : [];
  return autoFinishAt({
    allDone: step.value?.kind === 'finished' || core !== undefined,
    lastActivityAt: lastActivityAt.value,
    ...(cardioWaiting ? { cardioAfterMinutes: cardio.minutes } : {}),
    ...(core ? { coreLeftMinutes: circuitMinutes(coreLines) } : {}),
  });
});

/** Warm-up sets of an exercise passed by the user, kept with the session. */
function warmupSkipsOf(exerciseId: string): number | 'all' {
  return active.value?.plan.warmupSkips?.[exerciseId] ?? 0;
}

/**
 * Passes the proposed warm-up of an exercise: only the set shown (the ramp
 * goes on with the next one), or the whole warm-up of that machine.
 */
async function skipWarmup(exerciseId: string, scope: 'set' | 'all'): Promise<void> {
  const plan = active.value?.plan;
  if (!plan) return;
  const current = warmupSkipsOf(exerciseId);
  const next = scope === 'all' || current === 'all' ? 'all' : current + 1;
  await updatePlan({ ...plan, warmupSkips: { ...plan.warmupSkips, [exerciseId]: next } });
}

/** Next warm-up set to do before the first work set, with its place in the ramp. */
const warmup = computed(() => {
  const s = step.value;
  if (s?.kind !== 'exercise' || !active.value) return undefined;
  if (workSetsInSession(s.exerciseId).length > 0) return undefined;
  const skipped = warmupSkipsOf(s.exerciseId);
  if (skipped === 'all') return undefined;
  const entry = entryOf(s.exerciseId);
  const proposal = proposalFor(s.exerciseId);
  // No warm-up set with a help machine (lighter means more help), nor before a
  // first-time test set, which is already light.
  if (!entry || !proposal || entry.exercise.assisted || proposal.reason === 'testSet') {
    return undefined;
  }
  const done = setsInSession(s.exerciseId)
    .filter((set) => set.warmup)
    .map((set) => set.loadKg);
  const ramp = warmupRamp({
    exercise: entry.exercise,
    workLoadKg: proposal.loadKg,
    steps: stepsOf(entry),
    // First exercise: nothing logged yet, or only its own warm-up sets.
    isFirst: active.value.sets.every((set) => set.exerciseId === s.exerciseId && set.warmup),
  });
  // Sets done and sets passed both move along the ramp.
  const reached = rampPosition(ramp, done, skipped);
  const next = ramp[reached];
  return next ? { ...next, index: reached + 1, total: ramp.length } : undefined;
});

async function load(): Promise<void> {
  phase.value = 'loading';
  try {
    const { db } = await openAppDatabase();
    settings.value = await getSettings(db);
    history.value = await listDoneSessions(db);
    references.value = await listReferences(db);
    weighings.value = await listMeasurements(db);
    active.value = await getActiveSession(db);
    // A rest still running when the app was closed goes on where it was.
    if (restEndsAt.value === undefined) {
      const saved = restoredRest(active.value?.id, Date.now());
      restStartedAt.value = saved?.startedAt;
      restEndsAt.value = saved?.endsAt;
    }
    phase.value = active.value ? 'active' : 'idle';
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : String(error);
    phase.value = 'error';
  }
}

/** Saved first, shown second: the screen never shows a plan that a crash would lose. */
async function updatePlan(plan: SessionPlan): Promise<void> {
  const session = active.value;
  if (!session) return;
  const { db } = await openAppDatabase();
  await savePlan(db, session.id, plan);
  if (active.value?.id === session.id) active.value = { ...active.value, plan };
}

/** Express session: 3 exercises (compounds kept), isolation paired in supersets. */
const EXPRESS_EXERCISES = 3;

const expressPreview = computed<Exercise[]>(() => {
  if (!settings.value || !template.value) return [];
  return withSwaps(
    buildSession({
      template: template.value,
      favorites: favorites.value.map((e) => e.exercise),
      count: EXPRESS_EXERCISES,
      ...builderOptions(),
    }),
  );
});

/**
 * Pre-session: when the favorites do not fill the session, popular machines
 * (illustrated ones first) complete it. Empty when the favorites are enough.
 */
const readyMade = computed(() => {
  if (!settings.value || !template.value) return undefined;
  const count = exercisesPerSession(settings.value.sessionMinutes);
  if (preview.value.length >= count) return undefined;
  // Help machines need the body weight and are not in every gym: never suggested unasked.
  const popular = entries.value
    .filter((e) => isPopular(e.exercise.id) && !e.exercise.assisted)
    .map((e) => e.exercise)
    .sort((a, b) => Number(!!illustrationFor(b.id)) - Number(!!illustrationFor(a.id)));
  const session = readyMadeSession({
    template: template.value,
    favorites: favorites.value.map((e) => e.exercise),
    popular,
    count,
    ...builderOptions(),
  });
  if (session.suggestedIds.length === 0) return undefined;
  const exercises = withSwaps(session.exercises);
  return {
    exercises,
    // A suggested machine replaced by one of mine is no longer a suggestion.
    suggestedIds: session.suggestedIds.filter((id) => exercises.some((e) => e.id === id)),
  };
});

/** Stars the machines of the pre-session: the next sessions will use them. */
async function adoptReadyMade(): Promise<void> {
  for (const id of readyMade.value?.suggestedIds ?? []) {
    if (!entryOf(id)?.favorite) await toggleFavorite(id);
  }
}

/** Home workout: any catalog exercise doable with the equipment at home. */
const homePreview = computed<Exercise[]>(() => {
  if (!settings.value || !template.value) return [];
  const available = new Set(settings.value.homeEquipment);
  return buildSession({
    template: template.value,
    favorites: entries.value.map((e) => e.exercise).filter((e) => available.has(e.equipment)),
    count: exercisesPerSession(settings.value.sessionMinutes),
    ...builderOptions(),
  });
});

/** Where we are in the training block (4 normal weeks, then a lighter one). */
// During a session, the week of the session's day: past midnight, the light-week
// note still matches the sets planned at the start.
const cycle = computed(() =>
  cycleWeek(
    settings.value?.programStart ?? history.value[0]?.date ?? today(),
    active.value?.date ?? today(),
  ),
);

/** The exercises as they would be done in supersets, with the user's spared zone. */
function supersetBlocks<E extends Exercise>(exercises: readonly E[]): SessionBlock[] {
  const zone = settings.value?.protectedZone;
  return proposeSupersets(exercises, zone ? { protectedZone: zone } : {});
}

/** The cardio chosen on the start screen (kept in the shared settings). */
async function cardioOfSettings(): Promise<Pick<SessionPlan, 'cardio'>> {
  const { cardio } = await loadSettings();
  return cardio ? { cardio } : {};
}

/** The guided warm-up, offered at the start of every session unless turned off in the settings. */
async function warmupOffer(): Promise<Pick<SessionPlan, 'guidedWarmup'>> {
  const { guidedWarmup, coreRoutine } = await loadSettings();
  if (guidedWarmup === false) return {};
  const core = placementHas(coreRoutine?.placement, 'before');
  return { guidedWarmup: { step: 0, ...(core ? { core } : {}) } };
}

/** Warm-up offered and neither done nor skipped yet: it comes before the first machine. */
const guidedWarmupPending = computed(() => {
  const warmup = active.value?.plan.guidedWarmup;
  return warmup !== undefined && !warmup.done && !warmup.skipped;
});

async function setGuidedWarmup(change: { step?: number; done?: boolean; skipped?: boolean }) {
  const current = active.value?.plan.guidedWarmup;
  if (!active.value || !current) return;
  await updatePlan({ ...active.value.plan, guidedWarmup: { ...current, ...change } });
}

/** Ready-made session: its exercises in order, with their sets, reps and rests. */
async function startPreset(presetId: string): Promise<void> {
  const preset = presetSession(presetId);
  if (!preset || !settings.value || active.value) return;
  const lines = resolvePreset(preset, {
    isFavorite: (id) => entryOf(id)?.favorite === true,
    exists: (id) => entryOf(id) !== undefined,
  });
  if (lines.length === 0) return;
  const ids = lines.map((line) => line.chosenId);
  const plan: SessionPlan = {
    exercises: lines.map((line) => ({
      exerciseId: line.chosenId,
      sets: setsForWeek(line.sets, lighter()),
      repRange: line.reps,
      restSeconds: line.restSeconds,
      ...(line.timed ? { timed: true } : {}),
      ...(line.perSide ? { perSide: true } : {}),
    })),
    queue: startQueue(ids),
    ...(tiredToday.value ? { tired: true } : {}),
    ...(await cardioOfSettings()),
    ...(await warmupOffer()),
  };
  const { db } = await openAppDatabase();
  await startSession(db, {
    date: today(),
    templateId: `${PRESET_PREFIX}${preset.id}`,
    gymId: settings.value.currentGymId,
    plan,
  });
  active.value = await getActiveSession(db);
  restEndsAt.value = undefined;
  tiredToday.value = false;
  phase.value = 'active';
}

async function start(
  options: {
    express?: boolean;
    home?: boolean;
    readyMade?: boolean;
    custom?: string;
    /** Chosen on the screen for this session; the setting otherwise. Never forced. */
    supersets?: boolean;
  } = {},
): Promise<void> {
  // Never a second session over the one in progress.
  if (active.value) return;
  // A custom session: the exercises chosen by the user, in their order.
  const custom = options.custom
    ? (await loadSettings()).customSessions?.find((c) => c.id === options.custom)
    : undefined;
  const exercises = custom
    ? custom.exerciseIds
        .map((id) => entryOf(id)?.exercise)
        .filter((e): e is CatalogExercise => e !== undefined)
    : options.express
      ? expressPreview.value
      : options.home
        ? homePreview.value
        : options.readyMade
          ? (readyMade.value?.exercises ?? [])
          : preview.value;
  if (!template.value || exercises.length === 0 || !settings.value) return;
  const usual = !custom && !options.express && !options.home && !options.readyMade;
  if (usual) {
    await keepOrder(
      template.value.id,
      basePreview.value.map((e) => e.id),
    );
  }
  const sets = setsForWeek(setsPerExercise(settings.value.goal), lighter());
  const pairs =
    (options.supersets ?? settings.value.supersets) ? supersetPairs(supersetBlocks(exercises)) : [];
  // Partners side by side in the order.
  const ids: string[] = [];
  for (const e of exercises) {
    if (ids.includes(e.id)) continue;
    ids.push(e.id);
    const pair = pairs.find((p) => p[0] === e.id);
    if (pair) ids.push(pair[1]);
  }
  const plan: SessionPlan = {
    exercises: ids.map((exerciseId) => {
      // A copied ready-made session keeps its own sets, reps and rests.
      const line = custom?.lines?.[exerciseId];
      return line
        ? {
            exerciseId,
            sets: setsForWeek(line.sets, lighter()),
            repRange: line.reps,
            restSeconds: line.restSeconds,
            ...(line.timed ? { timed: true } : {}),
            ...(line.perSide ? { perSide: true } : {}),
          }
        : { exerciseId, sets };
    }),
    queue: startQueue(ids),
    ...(pairs.length > 0 ? { supersets: pairs } : {}),
    ...(options.express ? { express: true } : {}),
    ...(tiredToday.value ? { tired: true } : {}),
    ...(await cardioOfSettings()),
    ...(await warmupOffer()),
  };
  const { db } = await openAppDatabase();
  await startSession(db, {
    date: today(),
    templateId: custom ? `${CUSTOM_PREFIX}${custom.id}` : template.value.id,
    gymId: settings.value.currentGymId,
    plan,
  });
  active.value = await getActiveSession(db);
  restEndsAt.value = undefined;
  tiredToday.value = false;
  phase.value = 'active';
}

/** Records a set; finishes the exercise when its sets are done or the rules say stop. */
async function logSet(set: SetLog): Promise<void> {
  if (!active.value) return;
  const { db } = await openAppDatabase();
  // Compared before the set joins today's sets: the record to beat is the one shown.
  const realLoad = realLoadFor(set.exerciseId, set.loadKg);
  const beaten = beatsRecord({ ...set, loadKg: realLoad }, recordFor(set.exerciseId));
  const stored = await addSet(db, active.value.id, { ...set, doneAt: Date.now() });
  active.value = { ...active.value, sets: [...active.value.sets, stored] };
  // A warm-up set rests like a work set, but it is not one of the planned sets:
  // it neither moves the load, the records nor the count of sets done.
  if (set.warmup) {
    // Short: a warm-up set is light. A full rest after each of a heavy ramp
    // (3 min × 3) would also hold a superset partner for nine minutes.
    startRest(set.exerciseId, Math.min(WARMUP_REST_SECONDS, usualRest(set.exerciseId)));
    return;
  }
  recordBeaten.value = beaten
    ? { exerciseId: set.exerciseId, loadKg: realLoad, reps: set.reps }
    : recordBeaten.value?.exerciseId === set.exerciseId
      ? recordBeaten.value
      : undefined;
  lastSetBeatRecord.value = beaten;

  const entry = entryOf(set.exerciseId);
  const done = workSetsInSession(set.exerciseId).length;
  const target = plannedSets(set.exerciseId);
  const isLast = done >= target;
  const scale = entry && scaleOf(entry);
  const rule =
    entry &&
    nextSetProposal({
      set: toRealSet(scale, set),
      range: rangeOf(entry),
      steps: scale?.realSteps ?? stepsOf(entry),
      isLastSet: isLast,
    });
  let queue = active.value.plan.queue;
  if (isLast || rule?.action === 'stop') queue = completeExercise(queue, set.exerciseId);
  // Superset: straight to the partner, rest after the second exercise only.
  const superset = afterSupersetSet(active.value.plan.supersets ?? [], set.exerciseId, (id) =>
    queue.pending.includes(id),
  );
  if (superset.next) queue = startNow(queue, superset.next);
  if (queue !== active.value.plan.queue) await updatePlan({ ...active.value.plan, queue });
  // Rest of the exercise, the same whatever the feeling: longer on big movements.
  if (superset.rest) startRest(set.exerciseId);
  else restStartedAt.value = restEndsAt.value = undefined;
}

/** Rest after a warm-up set. */
const WARMUP_REST_SECONDS = 60;

/** Starts the rest of this exercise (its usual one unless told), from now. */
function startRest(exerciseId: string, seconds = usualRest(exerciseId)): void {
  const now = Date.now();
  restStartedAt.value = now;
  restEndsAt.value = now + seconds * 1000;
}

/** Rest of an exercise in the session: set on its plan line, or by kind of exercise. */
function usualRest(exerciseId: string): number {
  const kind = entryOf(exerciseId)?.exercise.kind ?? 'isolation';
  return (
    active.value?.plan.exercises.find((e) => e.exerciseId === exerciseId)?.restSeconds ??
    REST_SECONDS[kind].max
  );
}

/**
 * The rest after a set of this exercise, shown under the buttons before the tap.
 * None: first exercise of a superset, the partner comes straight after.
 */
function restPreview(exerciseId: string): number | undefined {
  const plan = active.value?.plan;
  if (!plan) return undefined;
  const superset = afterSupersetSet(plan.supersets ?? [], exerciseId, (id) =>
    plan.queue.pending.includes(id),
  );
  return superset.rest ? usualRest(exerciseId) : undefined;
}

/** The set just logged beat the record: the screen celebrates it. */
const lastSetBeatRecord = ref(false);

async function undoLastSet(): Promise<void> {
  const last = active.value?.sets.at(-1);
  if (!active.value || !last) return;
  const { db } = await openAppDatabase();
  await deleteSet(db, last.id);
  const sets = active.value.sets.slice(0, -1);
  // An exercise reopened by the undo goes back to the front of the queue.
  const queue = active.value.plan.queue.done.includes(last.exerciseId)
    ? startNow(
        {
          ...active.value.plan.queue,
          done: active.value.plan.queue.done.filter((id) => id !== last.exerciseId),
        },
        last.exerciseId,
      )
    : active.value.plan.queue;
  active.value = { ...active.value, sets };
  await updatePlan({ ...active.value.plan, queue });
  restEndsAt.value = undefined;
}

/**
 * Correction of a set validated too fast: load, reps, feeling, or a set that
 * was in fact a warm-up (or the other way round).
 */
async function editSessionSet(
  setId: string,
  values: Pick<SetLog, 'loadKg' | 'reps' | 'difficulty'> & {
    readonly rir?: number | undefined;
    readonly note?: string | undefined;
    readonly warmup?: boolean | undefined;
  },
): Promise<void> {
  const before = active.value?.sets.find((s) => s.id === setId);
  if (!active.value || !before) return;
  const { db } = await openAppDatabase();
  await updateSet(db, setId, values);
  active.value = {
    ...active.value,
    sets: active.value.sets.map((s) => {
      if (s.id !== setId) return s;
      const { rir: _rir, note: _note, warmup: _warmup, ...rest } = { ...s, ...values };
      const rir = 'rir' in values ? values.rir : s.rir;
      const note = 'note' in values ? values.note?.trim() : s.note;
      const warmup = values.warmup ?? s.warmup;
      return {
        ...rest,
        ...(rir !== undefined ? { rir } : {}),
        ...(note ? { note } : {}),
        ...(warmup ? { warmup: true } : {}),
      };
    }),
  };
  if (values.warmup !== undefined && values.warmup !== !!before.warmup) {
    await recountWorkSets(before.exerciseId);
  }
}

/**
 * After a set changed between warm-up and work: the exercise reopens if it now
 * lacks work sets, or ends if it now has them all.
 */
async function recountWorkSets(exerciseId: string): Promise<void> {
  if (!active.value) return;
  const queue = active.value.plan.queue;
  const done = workSetsInSession(exerciseId).length;
  const target = plannedSets(exerciseId);
  if (queue.done.includes(exerciseId) && done < target) {
    await updatePlan({
      ...active.value.plan,
      queue: startNow({ ...queue, done: queue.done.filter((id) => id !== exerciseId) }, exerciseId),
    });
  } else if (queue.pending.includes(exerciseId) && done >= target) {
    await updatePlan({ ...active.value.plan, queue: completeExercise(queue, exerciseId) });
  }
}

/** A set logged by mistake: removed; its exercise reopens if it now lacks sets. */
async function removeSessionSet(setId: string): Promise<void> {
  const removed = active.value?.sets.find((s) => s.id === setId);
  if (!active.value || !removed) return;
  const { db } = await openAppDatabase();
  await deleteSet(db, setId);
  active.value = { ...active.value, sets: active.value.sets.filter((s) => s.id !== setId) };
  const queue = active.value.plan.queue;
  const lacking =
    !removed.warmup &&
    queue.done.includes(removed.exerciseId) &&
    workSetsInSession(removed.exerciseId).length < plannedSets(removed.exerciseId);
  if (lacking) {
    await updatePlan({
      ...active.value.plan,
      queue: startNow(
        { ...queue, done: queue.done.filter((id) => id !== removed.exerciseId) },
        removed.exerciseId,
      ),
    });
  }
}

function alternatives(exerciseId: string): Alternative[] {
  const busy = entryOf(exerciseId)?.exercise;
  if (!busy || !active.value) return [];
  const queue = active.value.plan.queue;
  const inSession = new Set([
    ...queue.pending,
    ...queue.done,
    ...queue.waiting.map((w) => w.exerciseId),
  ]);
  return alternativesFor(busy, {
    remaining: queue.pending
      .filter((id) => id !== exerciseId)
      .map((id) => entryOf(id)?.exercise)
      .filter((e): e is CatalogExercise => !!e),
    otherFavorites: favorites.value.map((e) => e.exercise).filter((e) => !inSession.has(e.id)),
    loadFor: (id) => proposalFor(id)?.loadKg,
  });
}

async function markMachineBusy(exerciseId: string): Promise<void> {
  if (!active.value) return;
  await updatePlan({ ...active.value.plan, queue: markBusy(active.value.plan.queue, exerciseId) });
}

async function chooseAlternative(alternative: Alternative): Promise<void> {
  if (!active.value) return;
  const plan = active.value.plan;
  const exercises = plan.exercises.some((e) => e.exerciseId === alternative.exercise.id)
    ? plan.exercises
    : [
        ...plan.exercises,
        { exerciseId: alternative.exercise.id, sets: plannedSets(alternative.exercise.id) },
      ];
  await updatePlan({ ...plan, exercises, queue: startNow(plan.queue, alternative.exercise.id) });
}

/** Muscles of the session in progress: the main muscles of its planned exercises. */
const sessionMuscles = computed<MuscleId[]>(() => {
  const plan = active.value?.plan;
  if (!plan) return [];
  const due = template.value;
  const muscles = new Set<MuscleId>(due && due.id === active.value?.templateId ? due.muscles : []);
  for (const line of plan.exercises)
    for (const m of entryOf(line.exerciseId)?.exercise.primaryMuscles ?? []) muscles.add(m);
  return [...muscles];
});

async function machineFree(exerciseId: string): Promise<void> {
  if (!active.value) return;
  await updatePlan({ ...active.value.plan, queue: startNow(active.value.plan.queue, exerciseId) });
}

async function machineStillBusy(exerciseId: string): Promise<void> {
  if (!active.value) return;
  await updatePlan({ ...active.value.plan, queue: stillBusy(active.value.plan.queue, exerciseId) });
}

/** Removes exercises from the rest of the session (discomfort), without logging anything. */
async function removeExercises(exerciseIds: readonly string[]): Promise<void> {
  if (!active.value || exerciseIds.length === 0) return;
  const queue = exerciseIds.reduce(
    (q, id) => ({
      ...q,
      pending: q.pending.filter((p) => p !== id),
      waiting: q.waiting.filter((w) => w.exerciseId !== id),
    }),
    active.value.plan.queue,
  );
  await updatePlan({ ...active.value.plan, queue });
}

async function saveNote(note: string): Promise<void> {
  if (!active.value) return;
  const { db } = await openAppDatabase();
  await setSessionNote(db, active.value.id, note);
  const { note: _previous, ...rest } = active.value;
  active.value = note.trim() ? { ...rest, note: note.trim() } : rest;
}

async function skipExercise(exerciseId: string): Promise<void> {
  if (!active.value) return;
  await updatePlan({
    ...active.value.plan,
    queue: completeExercise(active.value.plan.queue, exerciseId),
  });
}

/**
 * One more set than planned. On the exercise just finished, it is reopened
 * so the extra set comes right now.
 */
async function extraSet(exerciseId: string): Promise<void> {
  if (!active.value) return;
  const plan = active.value.plan;
  const queue =
    previousInQueue(plan.queue) === exerciseId ? reopenPrevious(plan.queue) : plan.queue;
  await updatePlan({
    ...plan,
    exercises: withExtraSet(plan.exercises, exerciseId, plannedSets(exerciseId)),
    queue,
  });
}

/** "Not in shape" undone during the session: loads may go up again. */
async function backInShape(): Promise<void> {
  const plan = active.value?.plan;
  if (!plan?.tired) return;
  const { tired: _tired, ...rest } = plan;
  await updatePlan(rest);
}

/** Exercise added by hand, with the usual number of sets. */
async function addExerciseTo(
  place: typeof addExercise | typeof appendExercise,
  exerciseId: string,
): Promise<void> {
  if (!active.value || !settings.value) return;
  const plan = active.value.plan;
  const exercises = plan.exercises.some((e) => e.exerciseId === exerciseId)
    ? plan.exercises
    : [
        ...plan.exercises,
        {
          exerciseId,
          sets: setsForWeek(setsPerExercise(settings.value.goal), cycle.value.light),
        },
      ];
  await updatePlan({ ...plan, exercises, queue: place(plan.queue, exerciseId) });
}
/** Done now (reopened if already done). */
const addExerciseNow = (exerciseId: string) => addExerciseTo(addExercise, exerciseId);
/** From the session's program: the current exercise is not interrupted. */
const addExerciseLater = (exerciseId: string) => addExerciseTo(appendExercise, exerciseId);

/** Same movement on another machine: my machines and the common ones, not already in the session. */
function replacements(exerciseId: string): CatalogExercise[] {
  const exercise = entryOf(exerciseId)?.exercise;
  if (!exercise) return [];
  const queue = active.value?.plan.queue;
  // Before the session: the machines of the proposed session.
  const inSession = new Set(
    queue
      ? [...queue.pending, ...queue.done, ...queue.waiting.map((w) => w.exerciseId)]
      : [...preview.value, ...(readyMade.value?.exercises ?? [])].map((e) => e.id),
  );
  const candidates = entries.value
    .filter((e) => (e.favorite || isPopular(e.exercise.id)) && !inSession.has(e.exercise.id))
    .map((e) => e.exercise);
  return replacementsFor(exercise, candidates, (id) => entryOf(id)?.favorite === true);
}

/** The machine replaced from the preview by this one, if any. */
function swappedFrom(exerciseId: string): string | undefined {
  const swaps = settings.value?.swaps ?? {};
  return Object.keys(swaps).find((from) => swaps[from] === exerciseId);
}

/**
 * From the preview, before the session: this machine instead of that one,
 * kept for the next sessions until undone. Choosing the original back undoes it.
 */
async function swapPlanned(fromId: string, toId: string): Promise<void> {
  const original = swappedFrom(fromId) ?? fromId;
  const swaps = Object.fromEntries(
    Object.entries(settings.value?.swaps ?? {}).filter(
      ([from, to]) => from !== original && from !== toId && to !== toId,
    ),
  );
  if (toId !== original) swaps[original] = toId;
  settings.value = await updateSettings({ swaps });
}
const unswap = async (exerciseId: string): Promise<void> => {
  const original = swappedFrom(exerciseId);
  if (original) await swapPlanned(exerciseId, original);
};

/**
 * Where sets of this machine may really have been done: the same movement,
 * the machines of today's session and my machines first.
 */
function sameMovement(exerciseId: string): string[] {
  const exercise = entryOf(exerciseId)?.exercise;
  const queue = active.value?.plan.queue;
  if (!exercise) return [];
  const today = new Set([
    ...(queue?.pending ?? []),
    ...(queue?.done ?? []),
    ...(queue?.waiting.map((w) => w.exerciseId) ?? []),
  ]);
  const candidates = entries.value
    .filter((e) => e.favorite || isPopular(e.exercise.id) || today.has(e.exercise.id))
    .map((e) => e.exercise);
  return replacementsFor(
    exercise,
    candidates,
    (id) => today.has(id) || entryOf(id)?.favorite === true,
  ).map((e) => e.id);
}

/**
 * Another machine instead of this one. Sets already done here stay here (the
 * history stays right), the new machine gets the sets left to do.
 */
async function replaceExercise(fromId: string, toId: string): Promise<void> {
  if (!active.value) return;
  const plan = active.value.plan;
  const done = workSetsInSession(fromId).length;
  const line = plan.exercises.find((e) => e.exerciseId === fromId);
  const remaining = Math.max(1, plannedSets(fromId) - done);
  const others = plan.exercises.filter((e) => e.exerciseId !== toId);
  const exercises =
    done === 0
      ? others.map((e) => (e.exerciseId === fromId ? { ...e, exerciseId: toId } : e))
      : [...others, { ...(line ?? { sets: remaining }), exerciseId: toId, sets: remaining }];
  const queue =
    done === 0
      ? replaceInQueue(plan.queue, fromId, toId)
      : startNow(completeExercise(plan.queue, fromId), toId);
  const swap = (id: string) => (id === fromId ? toId : id);
  const supersets = plan.supersets?.map(([a, b]) => [swap(a), swap(b)] as const);
  await updatePlan({ ...plan, exercises, queue, ...(supersets ? { supersets } : {}) });
}

/** One place earlier or later among the exercises to come, a taken machine too. */
async function moveExercise(exerciseId: string, delta: -1 | 1): Promise<void> {
  if (!active.value) return;
  await updatePlan({
    ...active.value.plan,
    queue: moveUpcoming(active.value.plan.queue, exerciseId, delta),
  });
}

/** Removed from the rest of the session; with sets already done, it is simply finished. */
async function removeExercise(exerciseId: string): Promise<void> {
  if (!active.value) return;
  const queue = active.value.plan.queue;
  await updatePlan({
    ...active.value.plan,
    queue:
      setsInSession(exerciseId).length > 0
        ? completeExercise(queue, exerciseId)
        : removeFromQueue(queue, exerciseId),
  });
}

/** One set less than planned; the exercise ends if its sets are now all done. */
async function removePlannedSet(exerciseId: string): Promise<void> {
  if (!active.value) return;
  const plan = active.value.plan;
  const done = workSetsInSession(exerciseId).length;
  const exercises = withoutSet(plan.exercises, exerciseId, done);
  const target = exercises.find((e) => e.exerciseId === exerciseId)?.sets ?? 0;
  const queue =
    done > 0 && done >= target && plan.queue.pending.includes(exerciseId)
      ? completeExercise(plan.queue, exerciseId)
      : plan.queue;
  await updatePlan({ ...plan, exercises, queue });
}

/**
 * Sets logged on the wrong machine moved to the right one, in the session
 * in progress. Each machine keeps a true history.
 */
async function moveLoggedSets(setIds: readonly string[], toId: string): Promise<void> {
  const session = active.value;
  const moved = session?.sets.filter((s) => setIds.includes(s.id)) ?? [];
  const fromId = moved[0]?.exerciseId;
  if (!session || !fromId || fromId === toId) return;
  const { db } = await openAppDatabase();
  await moveSets(db, setIds, toId);
  active.value = {
    ...session,
    sets: session.sets.map((s) => (setIds.includes(s.id) ? { ...s, exerciseId: toId } : s)),
  };
  const plan = session.plan;
  const movedWork = moved.filter((s) => !s.warmup).length;
  const exercises = plan.exercises.some((e) => e.exerciseId === toId)
    ? plan.exercises
    : [...plan.exercises, { exerciseId: toId, sets: Math.max(movedWork, plannedSets(fromId)) }];
  const toTarget = exercises.find((e) => e.exerciseId === toId)?.sets ?? movedWork;
  const queue = afterMovingSets(plan.queue, {
    fromId,
    toId,
    fromHasSetsLeft: setsInSession(fromId).length > 0,
    toComplete: workSetsInSession(toId).length >= toTarget,
  });
  await updatePlan({ ...plan, exercises, queue });
}

/** Any change of a finished session (correction, forgotten set…), then the history again. */
async function editHistory(change: (db: SqlDatabase) => Promise<unknown>): Promise<void> {
  const { db } = await openAppDatabase();
  await change(db);
  history.value = await listDoneSessions(db);
  // Sessions deleted or moved to another day take their cardio with them.
  await useCardio().reload();
}

/**
 * A session done without the app. It starts from the last session of the
 * same type (same exercises, loads and reps), so only the differences are typed.
 */
async function addPastSession(input: { date: string; templateId: string }): Promise<string> {
  const { db } = await openAppDatabase();
  const previous = history.value.filter((s) => s.templateId === input.templateId).at(-1);
  const id = await addPastSessionRow(db, {
    ...input,
    gymId: settings.value?.currentGymId ?? 'default',
    sets: (previous?.sets ?? [])
      .filter((s) => !s.warmup)
      .map(({ exerciseId, loadKg, reps }) => ({ exerciseId, loadKg, reps, difficulty: 'ok' })),
  });
  history.value = await listDoneSessions(db);
  return id;
}

/** Supersets are an option: a pair can be split at any time, sets then follow as usual. */
async function splitSuperset(exerciseId: string): Promise<void> {
  if (!active.value) return;
  const supersets = (active.value.plan.supersets ?? []).filter((p) => !p.includes(exerciseId));
  const { supersets: _old, ...rest } = active.value.plan;
  await updatePlan(supersets.length > 0 ? { ...rest, supersets } : rest);
}

/** Back to the previous exercise, e.g. skipped too fast. Sets already logged stay. */
async function goBack(): Promise<void> {
  if (!active.value) return;
  await updatePlan({ ...active.value.plan, queue: reopenPrevious(active.value.plan.queue) });
  restEndsAt.value = undefined;
}

/**
 * Closes the session. `auto`: closed by itself after ten minutes without news
 * (see autoFinish.ts); its length then stops at the last action, not now.
 */
async function finish(options: { auto?: boolean; endedAt?: number } = {}): Promise<void> {
  if (!active.value) return;
  // A summary left open from an earlier session never stands for this one.
  summary.value = undefined;
  const { db } = await openAppDatabase();
  const work = active.value.sets.filter((s) => !s.warmup);
  const cardioMinutes = await cardioMinutesOf(db, active.value.id);
  if (active.value.sets.length === 0 && cardioMinutes === 0) {
    await abandonSession(db, active.value.id);
  } else {
    const { carryOver } = endSession(active.value.plan.queue);
    await finishSession(db, active.value.id, { ...active.value.plan, carryOver });
    await moveCoreProgram(active.value);
    const finished: SessionLog = {
      id: active.value.id,
      date: active.value.date,
      templateId: active.value.templateId,
      sets: active.value.sets,
    };
    // Records and workload on the real load (assisted machines counted backwards).
    const [realFinished] = withRealLoads(
      [finished],
      (id) => entryOf(id)?.exercise.assisted === true,
      () => bodyWeight.value ?? DEFAULT_BODY_WEIGHT_KG,
    );
    const real = realFinished ?? finished;
    const records = newRecords(realHistory.value, real);
    const all = [...history.value, finished];
    // Back to the old level: the pre-break reference is replaced by the new best.
    const backToLevel: string[] = [];
    if (settings.value?.comeback) {
      for (const reference of references.value) {
        // Compared in real load: on a help machine, less help is the progress.
        const best = bestRealSet(reference.exerciseId, finished.sets);
        // No usual load noted (0 kg): nothing to get back to.
        if (!best || reference.loadKg <= 0) continue;
        if (best.real >= realLoadFor(reference.exerciseId, reference.loadKg)) {
          backToLevel.push(reference.exerciseId);
          await setReference(db, { ...reference, loadKg: best.loadKg, date: finished.date });
        }
      }
      references.value = await listReferences(db);
    }
    const perWeek = settings.value?.sessionsPerWeek ?? 3;
    const badges = await addBadges(
      db,
      earnedBadges({
        sessions: all,
        sessionsPerWeek: perWeek,
        today: finished.date,
        recordsBeaten: records.length,
        backToLevelReached: backToLevel.length > 0,
      }),
      finished.date,
    );
    const workloadKg = workload(real.sets);
    const previous = realHistory.value.filter((s) => s.templateId === finished.templateId).at(-1);
    const minutes = sessionMinutes(active.value.plan.startedAt, options.endedAt ?? Date.now());
    const volumeGain = previous && volumeGainPercent(workload(previous.sets), workloadKg);
    const rest = averageRest(finished.sets);
    summary.value = {
      templateId: finished.templateId,
      sets: work.length,
      workloadKg,
      ...(minutes !== undefined ? { minutes } : {}),
      ...(volumeGain !== undefined ? { volumeGain } : {}),
      ...(cardioMinutes > 0 ? { cardioMinutes } : {}),
      ...(rest !== undefined ? { averageRest: rest } : {}),
      carryOver,
      ...(options.auto ? { autoFinished: true } : {}),
      records,
      backToLevel,
      badges,
      weeksOnPace: weeksOnPace(all, perWeek, finished.date).current,
      newMachines: [...new Set(work.map((s) => s.exerciseId))].filter(
        (id) => entryOf(id)?.favorite === false,
      ),
    };
  }
  active.value = undefined;
  restEndsAt.value = undefined;
  recordBeaten.value = undefined;
  lastSetBeatRecord.value = false;
  history.value = await listDoneSessions(db);
  if (settings.value) await rescheduleNotifications(settings.value);
  phase.value = summary.value ? 'finished' : 'idle';
}

/** The planned core circuit done: the next one next time, a level up when all was at the top. */
async function moveCoreProgram(session: ActiveSession): Promise<void> {
  const core = session.plan.core;
  if (!core || core.exerciseIds.length === 0) return;
  const lines = session.plan.exercises
    .filter((e) => core.exerciseIds.includes(e.exerciseId))
    .map(asCoreLine);
  const routine = routineAfterSession(
    (await loadSettings()).coreRoutine,
    { ...(core.circuit ? { circuit: core.circuit } : {}), lines },
    session.sets,
  );
  if (routine) settings.value = await updateSettings({ coreRoutine: routine });
}

async function saveReference(
  exerciseId: string,
  loadKg: number,
  reps: number,
  date: string = today(),
): Promise<void> {
  const { db } = await openAppDatabase();
  const reference = { exerciseId, loadKg, reps, date };
  await setReference(db, reference);
  references.value = [...references.value.filter((r) => r.exerciseId !== exerciseId), reference];
}

/** Load lifted on a machine, for the catalog and the card. */
function myLoadFor(exerciseId: string): MyLoad | undefined {
  const reference = references.value.find((r) => r.exerciseId === exerciseId);
  return myLoad({
    sessions: history.value
      .map((s) => ({ date: s.date, sets: s.sets.filter((set) => set.exerciseId === exerciseId) }))
      .filter((s) => s.sets.length > 0),
    ...(reference
      ? { noted: { loadKg: reference.loadKg, reps: reference.reps, date: reference.date } }
      : {}),
  });
}

/** The complete work set of an exercise with the most real load (least help on a help machine). */
function bestRealSet(
  exerciseId: string,
  sets: readonly SetLog[],
): { loadKg: number; real: number } | undefined {
  let best: { loadKg: number; real: number } | undefined;
  for (const set of sets) {
    if (set.exerciseId !== exerciseId || set.warmup || set.completeReps === false) continue;
    const real = realLoadFor(exerciseId, set.loadKg);
    if (!best || real > best.real) best = { loadKg: set.loadKg, real };
  }
  return best;
}

/** Best complete work set since the comeback started (as logged), for the "back to level" gauge. */
function bestSinceComeback(exerciseId: string): number | undefined {
  const since = settings.value?.comeback?.startedOn ?? '';
  const sets = history.value.filter((s) => s.date >= since).flatMap((s) => s.sets);
  return bestRealSet(exerciseId, sets)?.loadKg;
}

/** Weight typed in the profile: a weighing of today, shown in the Body tab too. */
async function saveBodyWeight(weightKg: number): Promise<void> {
  const { db } = await openAppDatabase();
  await addMeasurement(db, { date: today(), weightKg, measurements: {} });
  weighings.value = await listMeasurements(db);
}

/** One tap on the summary: the machines used today join "my machines". */
async function adoptMachines(ids: readonly string[]): Promise<void> {
  for (const id of ids) {
    if (entryOf(id)?.favorite === false) await toggleFavorite(id);
  }
  if (summary.value) summary.value = { ...summary.value, newMachines: [] };
}

function closeSummary(): void {
  summary.value = undefined;
  phase.value = 'idle';
}

/**
 * A double tap must not store a set, a session or its end twice: one of these
 * actions at a time (the second tap does nothing).
 */
const oneSessionWrite = oneAtATime();
const startOnce = oneSessionWrite(start);
const startPresetOnce = oneSessionWrite(startPreset);
const logSetOnce = oneSessionWrite(logSet);
const finishOnce = oneSessionWrite(finish);

export function useSession() {
  if (phase.value === 'loading') void load();
  return {
    phase,
    errorMessage,
    catalogState,
    settings,
    template,
    expressPreview,
    homePreview,
    readyMade,
    adoptReadyMade,
    cycle,
    supersetPartner: (id: string) =>
      active.value?.plan.supersets?.find((p) => p.includes(id))?.find((other) => other !== id),
    /** 1 or 2: place of the exercise in its superset, undefined outside one. */
    supersetPlace: (id: string) => {
      const pair = active.value?.plan.supersets?.find((p) => p.includes(id));
      return pair ? (pair[0] === id ? 1 : 2) : undefined;
    },
    supersetBlocks,
    lastDoneTemplateId,
    lastDoneSessionId: computed(() => lastDone.value?.id),
    history,
    realHistory,
    bodyWeight,
    weighings,
    saveBodyWeight,
    reloadWeighings: async () => {
      const { db } = await openAppDatabase();
      weighings.value = await listMeasurements(db);
    },
    realLoadFor,
    preview,
    canRebuild,
    rebuildSession,
    active,
    step,
    warmup,
    recordFor,
    lastSetBeatRecord,
    recordBeaten,
    skipWarmup,
    restEndsAt,
    restStartedAt,
    lastActivityAt,
    autoFinishDeadline,
    touch,
    summary,
    favoriteExercises: computed(() => favorites.value.map((e) => e.exercise)),
    crowded: computed(() => (active.value ? isCrowded(active.value.plan.queue) : false)),
    entryOf,
    stepsOf,
    proposalFor,
    tiredToday,
    /** Reps to aim for on an exercise in this session. */
    repRangeOf: (exerciseId: string) => {
      const entry = entryOf(exerciseId);
      return entry ? rangeOf(entry) : undefined;
    },
    lastTimeSets,
    lastTimeDate,
    lastTimes,
    previousFor,
    plannedSets,
    setsInSession,
    workSetsInSession,
    alternatives,
    start: startOnce,
    startPreset: startPresetOnce,
    /** Ready-made session line: seconds held, or reps per leg. */
    planned: (id: string) => active.value?.plan.exercises.find((e) => e.exerciseId === id),
    logSet: logSetOnce,
    restPreview,
    undoLastSet,
    editSessionSet,
    removeSessionSet,
    markMachineBusy,
    chooseAlternative,
    sessionMuscles,
    machineFree,
    machineStillBusy,
    skipExercise,
    goBack,
    splitSuperset,
    addExerciseNow,
    addExerciseLater,
    editHistory,
    addPastSession,
    extraSet,
    backInShape,
    replacements,
    neglected,
    swappedFrom,
    swapPlanned,
    unswap,
    sameMovement,
    replaceExercise,
    moveExercise,
    removeExercise,
    removePlannedSet,
    moveLoggedSets,
    canRemoveSet: (id: string) => plannedSets(id) > Math.max(1, workSetsInSession(id).length),
    canAddSet: (id: string) => plannedSets(id) < MAX_SETS,
    previousExercise: computed(() =>
      active.value ? previousInQueue(active.value.plan.queue) : undefined,
    ),
    saveNote,
    /** The planned cardio skipped today, or put back. */
    guidedWarmupPending,
    /** Next or previous step of the guided warm-up, kept if the app is closed. */
    guidedWarmupStep: (step: number) => setGuidedWarmup({ step }),
    /** End of the guided warm-up: done to the end, or skipped. */
    endGuidedWarmup: (skipped: boolean) =>
      setGuidedWarmup(skipped ? { skipped: true } : { done: true }),
    skipCardio: async (skipped: boolean) => {
      const cardio = active.value?.plan.cardio;
      if (!active.value || !cardio) return;
      const { skipped: _old, ...rest } = cardio;
      await updatePlan({ ...active.value.plan, cardio: skipped ? { ...rest, skipped } : rest });
    },
    removeExercises,
    /** Saved first, shown second (core circuit added or skipped, see useCoreCircuit). */
    changePlan: updatePlan,
    finish: finishOnce,
    adoptMachines,
    closeSummary,
    references,
    saveReference,
    myLoadFor,
    bestSinceComeback,
    endRest: () => (restEndsAt.value = undefined),
    /** A longer or shorter rest, without skipping it (never below now). */
    adjustRest: (seconds: number) => {
      if (restEndsAt.value === undefined) return;
      restEndsAt.value = Math.max(Date.now() + 1000, restEndsAt.value + seconds * 1000);
    },
    reload: load,
  };
}
