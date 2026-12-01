import { comebackStartLoad, type PauseLength } from './comeback';
import { floorStep, isMissingStepJump, stepDown, stepUp, type LoadSteps } from './loadSteps';
import type { Exercise, ExerciseKind, RepRange, SetLog } from './types';

export const DEFAULT_REP_RANGES: Readonly<Record<ExerciseKind, RepRange>> = {
  heavyCompound: { min: 8, max: 10 },
  machineCompound: { min: 10, max: 12 },
  isolation: { min: 12, max: 15 },
};

/**
 * Usual rest (the max is used). Heavy compounds get 2–3 min: with trained men,
 * 3 min gave more strength and muscle than 1 min (Schoenfeld 2016,
 * doi:10.1519/JSC.0000000000001272). Isolation needs less.
 */
export const REST_SECONDS: Readonly<Record<ExerciseKind, { min: number; max: number }>> = {
  heavyCompound: { min: 120, max: 180 },
  machineCompound: { min: 90, max: 120 },
  isolation: { min: 60, max: 90 },
};

/** When the next step is missing, the range is stretched by this many reps before jumping. */
export const MISSING_STEP_EXTRA_REPS = 3;

/**
 * Rep range of an exercise: the user's own for this machine, else the user's
 * own for every exercise (8–12, say), else the exercise's. Muscle grows over a wide range of
 * reps when the sets end close to failure (Schoenfeld et al. 2017,
 * doi:10.1519/JSC.0000000000002200; Schoenfeld et al. 2021, doi:10.3390/sports9020032):
 * the default only fits the range to the kind of exercise.
 */
export function repRangeFor(
  exercise: Exercise,
  own?: RepRange,
  machines?: Readonly<Record<string, RepRange>>,
): RepRange {
  return machines?.[exercise.id] ?? own ?? exercise.repRange ?? DEFAULT_REP_RANGES[exercise.kind];
}

/** Bounds of a range the user can set: from 1 to 30 reps, at least 2 reps wide. */
export const OWN_REP_RANGE = { lowest: 1, highest: 30, width: 2 } as const;

export function validRepRange(range: RepRange): boolean {
  return (
    Number.isInteger(range.min) &&
    Number.isInteger(range.max) &&
    range.min >= OWN_REP_RANGE.lowest &&
    range.max <= OWN_REP_RANGE.highest &&
    range.max - range.min >= OWN_REP_RANGE.width
  );
}

export type Reminder = 'rangeOfMotion' | 'technique';

export type SetProposalReason =
  | 'aboveRange'
  | 'easy'
  | 'inRange'
  | 'hard'
  | 'belowRange'
  | 'failure'
  | 'incompleteReps'
  | 'missingStep'
  | 'noHeavierStep';

export interface SetProposal {
  readonly action: 'increase' | 'keep' | 'decrease' | 'stop';
  readonly loadKg: number;
  readonly targetReps: number;
  readonly reason: SetProposalReason;
  readonly reminders: readonly Reminder[];
}

/** Rules between two sets of the same exercise, within a session. */
export function nextSetProposal(input: {
  set: SetLog;
  range: RepRange;
  steps: LoadSteps;
  isLastSet: boolean;
}): SetProposal {
  const { set, range, steps, isLastSet } = input;
  const current = floorStep(steps, set.loadKg);

  const goDown = (reason: SetProposalReason, reminders: readonly Reminder[] = []): SetProposal => {
    const lower = stepDown(steps, current);
    if (lower === undefined || isLastSet) {
      return { action: 'stop', loadKg: lower ?? current, targetReps: range.max, reason, reminders };
    }
    return { action: 'decrease', loadKg: lower, targetReps: range.max, reason, reminders };
  };
  const keep = (reason: SetProposalReason, targetReps = range.max): SetProposal => ({
    action: 'keep',
    loadKg: current,
    targetReps,
    reason,
    reminders: [],
  });

  // Rule 4: a rep without full range of motion does not count.
  if (set.completeReps === false) return goDown('incompleteReps', ['rangeOfMotion']);
  if (set.reps < range.min) return goDown('belowRange');
  // A set taken to failure with the reps in the range is a goal, not a problem:
  // failure or 1–2 reps short of it build as much muscle (Refalo et al. 2023,
  // Sports Med, meta-analysis on proximity to failure). The load stays; the
  // missed rep only lowers it when the reps fall below the range.
  if (set.difficulty === 'fail') return keep('failure');
  // Never heavier after a Limite set.
  if (set.difficulty === 'hard') return keep(set.reps > range.max ? 'hard' : 'inRange');

  const easy = set.difficulty === 'easy';
  if (!easy && set.reps <= range.max) return keep('inRange');

  const higher = stepUp(steps, current);
  if (higher === undefined) return keep('noHeavierStep');
  const stretchedMax = range.max + MISSING_STEP_EXTRA_REPS;
  if (!easy && isMissingStepJump(current, higher) && set.reps < stretchedMax) {
    return keep('missingStep', stretchedMax);
  }
  return {
    action: 'increase',
    loadKg: higher,
    targetReps: range.min,
    reason: easy ? 'easy' : 'aboveRange',
    reminders: [],
  };
}

export type SessionProposalReason =
  'allSetsAtTop' | 'raisedAndHeld' | 'keep' | 'repeatedFailure' | 'missingStep' | 'noHeavierStep';

export interface SessionProposal {
  readonly loadKg: number;
  readonly targetReps: number;
  readonly reason: SessionProposalReason;
  readonly reminders: readonly Reminder[];
}

/**
 * Starting load for the next session of an exercise.
 * `history` holds the sets of each past session on this exercise, oldest first.
 */
export function nextSessionProposal(input: {
  history: readonly (readonly SetLog[])[];
  range: RepRange;
  steps: LoadSteps;
}): SessionProposal | undefined {
  const { range, steps } = input;
  const sessions = input.history
    .map((sets) => sets.filter((set) => !set.warmup))
    .filter((sets) => sets.length > 0);
  const last = sessions.at(-1);
  if (!last) return undefined;

  const failed = (sets: readonly SetLog[]) => sets.some((set) => isFailedSet(set, range));
  const held = last.filter((set) => !isFailedSet(set, range));
  const firstLoad = floorStep(steps, (last[0] as SetLog).loadKg);
  const heldLoad =
    held.length > 0 ? floorStep(steps, Math.max(...held.map((s) => s.loadKg))) : firstLoad;

  const previous = sessions.at(-2);
  if (previous && failed(previous) && failed(last)) {
    return {
      loadKg: stepDown(steps, heldLoad) ?? heldLoad,
      targetReps: range.max,
      reason: 'repeatedFailure',
      reminders: ['technique'],
    };
  }

  const atLoad = last.filter((set) => floorStep(steps, set.loadKg) === heldLoad);
  if (
    !failed(last) &&
    atLoad.length === last.length &&
    last.every((set) => set.reps >= range.max)
  ) {
    const higher = stepUp(steps, heldLoad);
    if (higher === undefined)
      return { loadKg: heldLoad, targetReps: range.max, reason: 'noHeavierStep', reminders: [] };
    const stretchedMax = range.max + MISSING_STEP_EXTRA_REPS;
    if (isMissingStepJump(heldLoad, higher) && last.some((set) => set.reps < stretchedMax)) {
      return { loadKg: heldLoad, targetReps: stretchedMax, reason: 'missingStep', reminders: [] };
    }
    return { loadKg: higher, targetReps: range.min, reason: 'allSetsAtTop', reminders: [] };
  }

  return {
    loadKg: heldLoad,
    targetReps: range.max,
    reason: heldLoad > firstLoad ? 'raisedAndHeld' : 'keep',
    reminders: [],
  };
}

/** First time on a machine: a light test set, then the normal rules apply. */
export function firstTimeProposal(input: {
  range: RepRange;
  steps: LoadSteps;
  estimateKg?: number;
}): { loadKg: number; targetReps: number; testSet: true } {
  const { range, steps, estimateKg } = input;
  return {
    loadKg: floorStep(steps, estimateKg ?? 0),
    targetReps: range.max,
    testSet: true,
  };
}

/** Missed: incomplete reps, or fewer than the range. A set to failure within the range is not. */
function isFailedSet(set: SetLog, range: RepRange): boolean {
  return set.completeReps === false || set.reps < range.min;
}

/** Starting load of an exercise in a new session: history, then comeback reference, then a test set. */
export function startingProposal(input: {
  history: readonly (readonly SetLog[])[];
  range: RepRange;
  steps: LoadSteps;
  comeback?: { referenceKg: number; pause: PauseLength };
  /** Usual load noted on the machine card: the start when nothing is logged yet. */
  usual?: { loadKg: number; reps: number };
  /** Light estimate for a first time (see firstLoad.ts); the lightest step otherwise. */
  firstTimeKg?: number;
}): {
  loadKg: number;
  targetReps: number;
  kind: 'progression' | 'comeback' | 'usual' | 'testSet';
} {
  const { history, range, steps, comeback, usual, firstTimeKg } = input;
  const fromHistory = nextSessionProposal({ history, range, steps });
  if (fromHistory) {
    return { loadKg: fromHistory.loadKg, targetReps: fromHistory.targetReps, kind: 'progression' };
  }
  if (comeback) {
    return {
      loadKg: comebackStartLoad({ ...comeback, steps }),
      targetReps: range.max,
      kind: 'comeback',
    };
  }
  if (usual) {
    return {
      loadKg: floorStep(steps, usual.loadKg),
      targetReps: Math.min(range.max, Math.max(range.min, usual.reps)),
      kind: 'usual',
    };
  }
  const test = firstTimeProposal({
    range,
    steps,
    ...(firstTimeKg !== undefined ? { estimateKg: firstTimeKg } : {}),
  });
  return { loadKg: test.loadKg, targetReps: test.targetReps, kind: 'testSet' };
}

/**
 * "Not in shape today": the load set on the machine never goes past last time,
 * at any set of the session. On a help machine, more help is the lighter way.
 */
export function capForTiredDay(input: {
  loadKg: number;
  lastTimeLoadsKg: readonly number[];
  assisted: boolean;
}): number {
  const { loadKg, lastTimeLoadsKg, assisted } = input;
  if (lastTimeLoadsKg.length === 0) return loadKg;
  return assisted
    ? Math.max(loadKg, Math.min(...lastTimeLoadsKg))
    : Math.min(loadKg, Math.max(...lastTimeLoadsKg));
}
