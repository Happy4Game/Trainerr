import type { ExerciseQueue } from './busyMachine';
import type { GuidedStep } from './guidedSteps';
import type { ProtectedZone } from './muscles';
import type { SessionLine } from './presets';
import type { SetLog } from './types';

/**
 * Core work around the session: a short activation in the warm-up, and a
 * bodyweight circuit at the end, before "Finish". Three circuits take turns so
 * that the six-pack (crunch, leg raises), the anti-extension and side holds
 * (plank, side plank) and the anti-rotation (dead bug) are all worked.
 *
 * Big muscles first, small ones at the end (ACSM 2009, exercise order): the
 * abs keep the trunk stiff on squats and deadlifts, so the real work comes
 * after the machines and the activation stays light. The holds and the dead
 * bug follow McGill's "big three" for a spine-friendly core. Visible abs come
 * from losing fat, not from crunches alone (Vispute et al., 2011). Sets,
 * reps and levels to be validated by a coach.
 */
export type CorePlacement = 'before' | 'after' | 'both' | 'off';
export type CircuitId = 'A' | 'B' | 'C';

export interface CoreLine extends SessionLine {
  readonly exerciseId: string;
}

/** Kept in the settings: where the core work is offered, the level and the rotation. */
export interface CoreRoutine {
  /** Both by default: activation before, circuit after. */
  readonly placement?: CorePlacement;
  /** Level of the planned program, from 1. */
  readonly level?: number;
  /** Circuit of the last session where it was done. */
  readonly lastCircuit?: CircuitId;
  /** The user's own circuit, used instead of the planned one when set. */
  readonly custom?: readonly CoreLine[];
}

export const CORE_CIRCUIT_IDS: readonly CircuitId[] = ['A', 'B', 'C'];
export const MAX_CORE_LEVEL = 5;
/** Short rests: the abs recover fast and the whole circuit fits in about ten minutes. */
const REST = 30;

/** Level 1 of each circuit; each level adds 2 reps, or 5 s to a hold. */
export const CORE_CIRCUITS: Readonly<Record<CircuitId, readonly CoreLine[]>> = {
  // Six-pack and front hold.
  A: [
    { exerciseId: 'Crunches', sets: 3, reps: { min: 12, max: 15 }, restSeconds: REST },
    {
      exerciseId: 'Flat_Bench_Lying_Leg_Raise',
      sets: 3,
      reps: { min: 10, max: 12 },
      restSeconds: REST,
    },
    { exerciseId: 'Plank', sets: 3, reps: { min: 20, max: 30 }, restSeconds: REST, timed: true },
  ],
  // Anti-rotation and side hold.
  B: [
    {
      exerciseId: 'Dead_Bug',
      sets: 3,
      reps: { min: 8, max: 10 },
      restSeconds: REST,
      perSide: true,
    },
    {
      exerciseId: 'Side_Bridge',
      sets: 3,
      reps: { min: 20, max: 30 },
      restSeconds: REST,
      timed: true,
      perSide: true,
    },
    { exerciseId: 'Bent-Knee_Hip_Raise', sets: 3, reps: { min: 10, max: 12 }, restSeconds: REST },
  ],
  // Obliques and front hold.
  C: [
    {
      exerciseId: 'Air_Bike',
      sets: 3,
      reps: { min: 10, max: 12 },
      restSeconds: REST,
      perSide: true,
    },
    {
      exerciseId: 'Cross-Body_Crunch',
      sets: 3,
      reps: { min: 8, max: 10 },
      restSeconds: REST,
      perSide: true,
    },
    { exerciseId: 'Plank', sets: 3, reps: { min: 20, max: 30 }, restSeconds: REST, timed: true },
  ],
};

/** Two gentle moves added to the guided warm-up: the trunk wakes up without getting tired. */
export const CORE_ACTIVATION: readonly GuidedStep[] = [
  { id: 'deadBug', seconds: 40, muscles: ['abs'] },
  { id: 'birdDog', seconds: 40, sides: true, muscles: ['abs', 'lowerBack', 'glutes'] },
];

/** Leg raises pull on the lower back through the hip flexors: the dead bug instead. */
const BACK_STRAIN = new Set(['Flat_Bench_Lying_Leg_Raise', 'Bent-Knee_Hip_Raise']);
const BACK_FRIENDLY = 'Dead_Bug';

function clampLevel(level: number | undefined): number {
  if (level === undefined || !Number.isFinite(level)) return 1;
  return Math.min(MAX_CORE_LEVEL, Math.max(1, Math.floor(level)));
}

export function circuitAtLevel(id: CircuitId, level: number): CoreLine[] {
  const steps = clampLevel(level) - 1;
  return CORE_CIRCUITS[id].map((line) => {
    const add = steps * (line.timed ? 5 : 2);
    return { ...line, reps: { min: line.reps.min + add, max: line.reps.max + add } };
  });
}

export function nextCircuit(last: CircuitId | undefined): CircuitId {
  if (last === undefined) return 'A';
  const index = CORE_CIRCUIT_IDS.indexOf(last);
  return CORE_CIRCUIT_IDS[(index + 1) % CORE_CIRCUIT_IDS.length] ?? 'A';
}

export function placementHas(
  placement: CorePlacement | undefined,
  moment: 'before' | 'after',
): boolean {
  const chosen = placement ?? 'both';
  return chosen === 'both' || chosen === moment;
}

/** The circuit of the day: the user's own one, or the next planned one at the level reached. */
export function coreLinesFor(
  routine: CoreRoutine | undefined,
  protectedZone?: ProtectedZone,
): { circuit?: CircuitId; level?: number; lines: CoreLine[] } {
  if (routine?.custom && routine.custom.length > 0) return { lines: [...routine.custom] };
  const circuit = nextCircuit(routine?.lastCircuit);
  const level = clampLevel(routine?.level);
  const lines = circuitAtLevel(circuit, level);
  return { circuit, level, lines: protectedZone === 'back' ? spareBack(lines, level) : lines };
}

function spareBack(lines: readonly CoreLine[], level: number): CoreLine[] {
  const deadBug = circuitAtLevel('B', level).find((l) => l.exerciseId === BACK_FRIENDLY);
  const result: CoreLine[] = [];
  for (const line of lines) {
    const kept = BACK_STRAIN.has(line.exerciseId) ? deadBug : line;
    if (kept && !result.some((l) => l.exerciseId === kept.exerciseId)) result.push(kept);
  }
  return result;
}

/** About 3 s per rep, each side counted, plus the rest after each set. */
const REP_SECONDS = 3;

export function circuitMinutes(lines: readonly CoreLine[]): number {
  const seconds = lines.reduce((total, line) => {
    const work = line.reps.max * (line.timed ? 1 : REP_SECONDS) * (line.perSide ? 2 : 1);
    return total + line.sets * (work + line.restSeconds);
  }, 0);
  return Math.ceil(seconds / 60);
}

/** Every planned set of every exercise at the top of its range: the next level is due. */
export function levelReached(lines: readonly CoreLine[], sets: readonly SetLog[]): boolean {
  if (lines.length === 0) return false;
  return lines.every((line) => {
    const work = sets.filter((s) => s.exerciseId === line.exerciseId && !s.warmup);
    return work.length >= line.sets && work.every((s) => s.reps >= line.reps.max);
  });
}

export function nextCoreLevel(level: number | undefined, reached: boolean): number {
  const current = clampLevel(level);
  return reached ? Math.min(MAX_CORE_LEVEL, current + 1) : current;
}

/**
 * The core exercises still to do when they are all that is left: the session
 * may then close by itself, a little later. Undefined otherwise.
 */
export function coreLeft(queue: ExerciseQueue, coreIds: readonly string[]): string[] | undefined {
  if (queue.waiting.length > 0 || queue.pending.length === 0) return undefined;
  if (!queue.pending.every((id) => coreIds.includes(id))) return undefined;
  return [...queue.pending];
}

/**
 * The planned program after a session where the circuit was done (one set at
 * least): the next circuit comes next time, a level up when all was at the
 * top. Undefined when nothing changes (not done, or the user's own circuit).
 */
export function routineAfterSession(
  routine: CoreRoutine | undefined,
  done: { readonly circuit?: CircuitId; readonly lines: readonly CoreLine[] },
  sets: readonly SetLog[],
): CoreRoutine | undefined {
  if (done.circuit === undefined) return undefined;
  const ids = new Set(done.lines.map((l) => l.exerciseId));
  if (!sets.some((s) => ids.has(s.exerciseId) && !s.warmup)) return undefined;
  return {
    ...routine,
    level: nextCoreLevel(routine?.level, levelReached(done.lines, sets)),
    lastCircuit: done.circuit,
  };
}

/** An exercise of the session plan, as the plan stores it (see sessionRepository.ts). */
export interface PlannedLine {
  readonly exerciseId: string;
  readonly sets: number;
  readonly repRange?: { readonly min: number; readonly max: number };
  readonly restSeconds?: number;
  readonly timed?: boolean;
  readonly perSide?: boolean;
}

/** Without its own range (never the case for a circuit added by the app): the usual 10–15. */
const FALLBACK_LINE = { reps: { min: 10, max: 15 }, restSeconds: REST };

export function asCoreLine(planned: PlannedLine): CoreLine {
  return {
    exerciseId: planned.exerciseId,
    sets: planned.sets,
    reps: planned.repRange ?? FALLBACK_LINE.reps,
    restSeconds: planned.restSeconds ?? FALLBACK_LINE.restSeconds,
    ...(planned.timed ? { timed: true } : {}),
    ...(planned.perSide ? { perSide: true } : {}),
  };
}

export function asPlannedLine(line: CoreLine): PlannedLine {
  return {
    exerciseId: line.exerciseId,
    sets: line.sets,
    repRange: line.reps,
    restSeconds: line.restSeconds,
    ...(line.timed ? { timed: true } : {}),
    ...(line.perSide ? { perSide: true } : {}),
  };
}

/** The user's own circuit as the line editor shows it: the order, and each exercise's line. */
export function editableCircuit(lines: readonly CoreLine[]): {
  exerciseIds: string[];
  lines: Record<string, SessionLine>;
} {
  const exerciseIds: string[] = [];
  const byId: Record<string, SessionLine> = {};
  for (const { exerciseId, ...line } of lines) {
    if (exerciseIds.includes(exerciseId)) continue;
    exerciseIds.push(exerciseId);
    byId[exerciseId] = line;
  }
  return { exerciseIds, lines: byId };
}

/** Back from the editor; an exercise added without a line gets the circuit's usual one. */
export function savedCircuit(
  exerciseIds: readonly string[],
  lines: Readonly<Record<string, SessionLine>>,
): CoreLine[] {
  return exerciseIds.map((exerciseId) => ({
    exerciseId,
    ...(lines[exerciseId] ?? { sets: 3, ...FALLBACK_LINE }),
  }));
}
