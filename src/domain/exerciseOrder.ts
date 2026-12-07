import type { MuscleId } from './muscles';
import type { Exercise } from './types';

/**
 * Exercise order in a session (ACSM 2009, Simão 2012, Nunes 2021): heavy
 * compounds first, then secondary compounds, then isolation. An isolation
 * exercise never comes before a compound that works the same muscle: the
 * small muscle tired first would limit the big lift.
 */
export type OrderRole = 'mainCompound' | 'secondaryCompound' | 'isolation';

const ROLE_RANK: Readonly<Record<OrderRole, number>> = {
  mainCompound: 0,
  secondaryCompound: 1,
  isolation: 2,
};

export function roleOf(exercise: Pick<Exercise, 'kind'>): OrderRole {
  if (exercise.kind === 'heavyCompound') return 'mainCompound';
  return exercise.kind === 'machineCompound' ? 'secondaryCompound' : 'isolation';
}

/**
 * Movement pattern: the main muscles, compound or isolation, and the bench
 * angle (the id says it: free-exercise-db names). Barbell, dumbbell and machine
 * bench press are one movement: same chest activation (Saeterbakken 2011), so
 * doing two of them in a row adds little; the incline press works more of the
 * upper chest (Chaves 2020) and the dips another angle.
 */
export function movementOf(exercise: Pick<Exercise, 'id' | 'kind' | 'primaryMuscles'>): string {
  const family = roleOf(exercise) === 'isolation' ? 'isolation' : 'compound';
  const muscles = [...exercise.primaryMuscles].sort().join('+');
  return `${family}:${muscles}:${angleOf(exercise.id)}`;
}

function angleOf(id: string): string {
  if (/incline/i.test(id)) return 'incline';
  if (/decline/i.test(id)) return 'decline';
  return /dip/i.test(id) ? 'dip' : 'flat';
}

/** Two different exercises doing the same movement (Kassiano 2022: redundant variety). */
export function sameMovement(
  a: Pick<Exercise, 'id' | 'kind' | 'primaryMuscles'>,
  b: Pick<Exercise, 'id' | 'kind' | 'primaryMuscles'>,
): boolean {
  if (a.id === b.id || a.primaryMuscles.length === 0) return false;
  return movementOf(a) === movementOf(b);
}

export interface OrderIssue {
  /** Isolation exercise placed too early. */
  readonly isolationId: string;
  /** Later compound working the same muscle. */
  readonly compoundId: string;
  readonly muscle: MuscleId;
}

/** Isolation exercises placed before a compound that works their main muscle. */
export function orderIssues(exercises: readonly Exercise[]): OrderIssue[] {
  const issues: OrderIssue[] = [];
  exercises.forEach((isolation, index) => {
    if (roleOf(isolation) !== 'isolation') return;
    for (const compound of exercises.slice(index + 1)) {
      if (roleOf(compound) === 'isolation') continue;
      const worked = [...compound.primaryMuscles, ...compound.secondaryMuscles];
      const muscle = isolation.primaryMuscles.find((m) => worked.includes(m));
      if (muscle) {
        issues.push({ isolationId: isolation.id, compoundId: compound.id, muscle });
        return;
      }
    }
  });
  return issues;
}

/** Recommended order: by role, keeping the user's order within a role. */
export function recommendedOrder<E extends Exercise>(
  exercises: readonly E[],
  role: (exercise: E) => OrderRole = roleOf,
): E[] {
  return exercises
    .map((e, index) => ({ e, index }))
    .sort((a, b) => ROLE_RANK[role(a.e)] - ROLE_RANK[role(b.e)] || a.index - b.index)
    .map(({ e }) => e);
}
