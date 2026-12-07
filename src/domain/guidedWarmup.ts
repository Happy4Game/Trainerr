import { CORE_ACTIVATION } from './coreProgram';
import { stepsMinutes, type GuidedStep } from './guidedSteps';
import { MOBILITY_MOVES } from './mobility';

/**
 * Guided joint warm-up offered at the start of every session, one move at a
 * time like the session itself, each with a countdown. The whole body, head
 * to toe, in about 5 minutes. Dynamic moves only: long static stretches (60 s
 * or more per muscle) lower strength right after (Behm & Chaouachi, 2011). The
 * approach sets of the first machine then finish the warm-up. Content to be
 * validated by a coach or a physiotherapist.
 */
export type WarmupStep = GuidedStep;

/**
 * Every joint move, head to toe, each with its length; then, when the core
 * work is on, two gentle core moves to finish (see coreProgram.ts).
 */
export function guidedWarmup(options: { coreActivation?: boolean } = {}): WarmupStep[] {
  const joints = MOBILITY_MOVES.map(({ id, seconds }) => ({ id, seconds }));
  return options.coreActivation ? [...joints, ...CORE_ACTIVATION] : joints;
}

/** Length in minutes, rounded, at least 1. */
export function warmupMinutes(steps: readonly WarmupStep[]): number {
  return stepsMinutes(steps);
}
