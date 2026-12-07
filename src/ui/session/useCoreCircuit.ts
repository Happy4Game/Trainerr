import { computed } from 'vue';
import { appendExercise } from '@/domain/busyMachine';
import {
  asPlannedLine,
  circuitMinutes,
  coreLinesFor,
  placementHas,
  type CircuitId,
  type CoreLine,
} from '@/domain/coreProgram';
import { useSettings } from '@/ui/useSettings';
import { useSession } from './useSession';

export interface CoreOffer {
  readonly circuit?: CircuitId;
  readonly level?: number;
  readonly lines: readonly CoreLine[];
  readonly minutes: number;
}

/**
 * The core circuit offered once the machines are done, before "Finish": the
 * planned one (or the user's own), added to the end of the session like any
 * exercise. Its sets count in the weekly sets and the progression.
 */
export function useCoreCircuit() {
  const session = useSession();
  const { settings } = useSettings();

  const offer = computed<CoreOffer | undefined>(() => {
    const active = session.active.value;
    const routine = settings.value?.coreRoutine;
    if (!active || active.plan.core || !placementHas(routine?.placement, 'after')) return undefined;
    const { lines, ...planned } = coreLinesFor(routine, settings.value?.protectedZone);
    // An exercise already in the session (the plank of a ready-made one) is not done twice.
    const kept = lines.filter(
      (l) =>
        session.entryOf(l.exerciseId) !== undefined &&
        !active.plan.exercises.some((e) => e.exerciseId === l.exerciseId),
    );
    if (kept.length === 0) return undefined;
    return { ...planned, lines: kept, minutes: circuitMinutes(kept) };
  });

  async function start(): Promise<void> {
    const active = session.active.value;
    const chosen = offer.value;
    if (!active || !chosen) return;
    const ids = chosen.lines.map((l) => l.exerciseId);
    await session.changePlan({
      ...active.plan,
      exercises: [...active.plan.exercises, ...chosen.lines.map(asPlannedLine)],
      queue: ids.reduce(appendExercise, active.plan.queue),
      core: { exerciseIds: ids, ...(chosen.circuit ? { circuit: chosen.circuit } : {}) },
    });
  }

  async function skip(): Promise<void> {
    const active = session.active.value;
    if (!active) return;
    await session.changePlan({ ...active.plan, core: { exerciseIds: [], skipped: true } });
  }

  return { offer, start, skip };
}
