import { recommendedOrder, roleOf, sameMovement } from './exerciseOrder';
import { PROTECTED_ZONE_MUSCLES, type MuscleId, type ProtectedZone } from './muscles';
import type { SessionTemplate } from './trainingModels';
import type { Exercise } from './types';

export type Goal = 'hypertrophy' | 'maintenance' | 'strength';
export type SessionMinutes = 30 | 45 | 60 | 90;

/** Questionnaire: 3 exercises for 30 min, 4 for 45, 5 for 1 h; 6 for 1 h 30 (to be validated). */
const EXERCISES_PER_SESSION: Readonly<Record<SessionMinutes, number>> = {
  30: 3,
  45: 4,
  60: 5,
  90: 6,
};

export function exercisesPerSession(minutes: SessionMinutes): number {
  return EXERCISES_PER_SESSION[minutes];
}

/**
 * Hypertrophy: 3 sets per exercise lands most muscles in the 10–20 weekly sets
 * zone with 2 sessions a week. Maintenance: about half the volume (to be validated).
 */
export function setsPerExercise(goal: Goal, comebackCap?: number): number {
  const sets = goal === 'maintenance' ? 2 : 3;
  return comebackCap === undefined ? sets : Math.min(sets, comebackCap);
}

const MAX_COMPOUNDS = 4;

interface BuildInput {
  template: SessionTemplate;
  favorites: readonly Exercise[];
  count: number;
  protectedZone?: ProtectedZone;
  /** Machines that complement the user's other sport, shown first. */
  priorityIds?: ReadonlySet<string>;
  /** Exercises already in the session: their muscles are worked, their movements done. */
  alreadyChosen?: readonly Exercise[];
  /** Muscles short of their weekly sets: on a tie, the exercise working them wins. */
  neglected?: readonly MuscleId[];
}

/** Favorites that fit the session: its type, its muscles, nothing on the spared zone. */
function eligibleFor({ template, favorites, protectedZone }: BuildInput): Exercise[] {
  const spared = protectedZone ? PROTECTED_ZONE_MUSCLES[protectedZone] : [];
  return favorites
    .filter((e) => template.groups.includes(e.group))
    .filter((e) => e.primaryMuscles.some((m) => template.muscles.includes(m)))
    .filter((e) => !e.primaryMuscles.some((m) => spared.includes(m)));
}

/**
 * Picks the exercises of a session among the favorites: compounds first (about
 * 60 %, at most 4), then isolation, each time the one adding the most muscles
 * not yet worked, never the same movement twice while other exercises remain.
 * Variant B starts from the other half of the favorites so that A and B use
 * different machines.
 */
export function buildSession(input: BuildInput): Exercise[] {
  const { template, count, priorityIds } = input;
  const eligible = eligibleFor(input)
    .map((e, index) => ({ e, index }))
    .sort((a, b) => priority(b.e, priorityIds) - priority(a.e, priorityIds) || a.index - b.index)
    .map(({ e }) => e);

  const forVariant = (list: Exercise[]) =>
    template.variant === 'B' ? rotate(list, Math.ceil(list.length / 2)) : list;
  const compounds = forVariant(eligible.filter((e) => e.kind !== 'isolation'));
  const isolations = forVariant(eligible.filter((e) => e.kind === 'isolation'));

  const compoundTarget = Math.min(MAX_COMPOUNDS, Math.ceil(count * 0.6), compounds.length);
  const already = input.alreadyChosen ?? [];
  const covered = new Set<MuscleId>(already.flatMap((e) => e.primaryMuscles));
  const neglected = new Set(input.neglected);
  const chosen: Exercise[] = [];
  const fill = (candidates: readonly Exercise[], upTo: number, allowRepeat = false) => {
    const fresh = candidates.filter((e) => !chosen.includes(e));
    const inSession = [...already, ...chosen];
    chosen.push(
      ...pickCovering(fresh, upTo - chosen.length, covered, neglected, inSession, allowRepeat),
    );
  };
  fill(compounds, compoundTarget);
  fill(isolations, count);
  // Short of exercises: other compounds, then a movement done twice, rather than a short session.
  fill(compounds, count);
  fill([...compounds, ...isolations], count, true);
  return recommendedOrder(chosen);
}

/**
 * The session of a type as it was last time, so that each machine keeps its
 * place and the loads of the history stay comparable: an exercise done later
 * in a session gets fewer reps (Simão 2005, 2007). Only the exercises that no
 * longer fit (machine removed, spared zone, repeated movement) leave, and
 * buildSession fills their places.
 */
export function stableSession(input: BuildInput & { previous: readonly Exercise[] }): Exercise[] {
  const eligibleIds = new Set(eligibleFor(input).map((e) => e.id));
  // Each place of last time: the exercise, or undefined when it has to go.
  const places: (Exercise | undefined)[] = [];
  for (const e of input.previous.slice(0, input.count)) {
    const fits =
      eligibleIds.has(e.id) && !places.some((k) => k && (k.id === e.id || sameMovement(k, e)));
    places.push(fits ? e : undefined);
  }
  const kept = places.filter((e): e is Exercise => e !== undefined);
  if (kept.length === 0) return buildSession(input);
  const fills = buildSession({
    ...input,
    favorites: input.favorites.filter((f) => !kept.some((k) => k.id === f.id)),
    count: input.count - kept.length,
    alreadyChosen: [...(input.alreadyChosen ?? []), ...kept],
  });
  // A new exercise takes the place left by one of the same role.
  const session = input.previous.slice(0, input.count).flatMap((old, index) => {
    const here = places[index];
    if (here) return [here];
    const i = fills.findIndex((f) => roleOf(f) === roleOf(old));
    return i < 0 ? [] : fills.splice(i, 1);
  });
  return recommendedOrder([...session, ...fills]);
}

/**
 * Machines left over last time (they stayed taken) come back first, but each
 * in its place in the order: a carried isolation still comes after the
 * compounds, so the small muscle is not tired before the big lift.
 */
export function withCarryOver<E extends Exercise>(
  carried: readonly E[],
  built: readonly E[],
  count: number,
): E[] {
  return recommendedOrder([...carried, ...built].slice(0, Math.max(count, carried.length)));
}

/**
 * "Pre-session" when the favorites are too few: my machines first, completed
 * with popular machines (given in order of preference) for the muscles not
 * worked yet. The suggested ones are listed apart so the screen can offer to
 * add them to my machines.
 */
export function readyMadeSession(input: {
  template: SessionTemplate;
  favorites: readonly Exercise[];
  popular: readonly Exercise[];
  count: number;
  protectedZone?: ProtectedZone;
  neglected?: readonly MuscleId[];
}): { exercises: Exercise[]; suggestedIds: string[] } {
  const { template, count, protectedZone } = input;
  const zone = {
    ...(protectedZone ? { protectedZone } : {}),
    ...(input.neglected ? { neglected: input.neglected } : {}),
  };
  const mine = buildSession({ template, favorites: input.favorites, count, ...zone });
  if (mine.length >= count) return { exercises: mine, suggestedIds: [] };

  const suggested = buildSession({
    template,
    favorites: input.popular.filter((e) => !mine.some((m) => m.id === e.id)),
    count: count - mine.length,
    alreadyChosen: mine,
    ...zone,
  });
  const exercises = recommendedOrder([...mine, ...suggested]);
  return { exercises, suggestedIds: suggested.map((e) => e.id) };
}

/**
 * Greedy: each time the exercise adding the most muscles not worked yet in the
 * session (2 points each), then working muscles behind on their week (1 point).
 * A movement already in the session is left out unless `allowRepeat`.
 */
function pickCovering(
  candidates: readonly Exercise[],
  count: number,
  covered: Set<MuscleId>,
  neglected: ReadonlySet<MuscleId>,
  inSession: readonly Exercise[],
  allowRepeat: boolean,
) {
  const pool = [...candidates];
  const picked: Exercise[] = [];
  const repeats = (e: Exercise) =>
    !allowRepeat && [...inSession, ...picked].some((done) => sameMovement(done, e));
  while (picked.length < count) {
    let bestIndex = -1;
    let bestGain = -1;
    pool.forEach((e, index) => {
      if (repeats(e)) return;
      const gain =
        e.primaryMuscles.filter((m) => !covered.has(m)).length * 2 +
        e.primaryMuscles.filter((m) => neglected.has(m)).length;
      if (gain > bestGain) {
        bestGain = gain;
        bestIndex = index;
      }
    });
    if (bestIndex < 0) break;
    const [best] = pool.splice(bestIndex, 1) as [Exercise];
    best.primaryMuscles.forEach((m) => covered.add(m));
    picked.push(best);
  }
  return picked;
}

function priority(exercise: Exercise, priorityIds: ReadonlySet<string> | undefined): number {
  return priorityIds?.has(exercise.id) ? 1 : 0;
}

function rotate<T>(list: readonly T[], by: number): T[] {
  return [...list.slice(by), ...list.slice(0, by)];
}

/** More sets than planned stay reasonable: beyond 10, better do another exercise. */
export const MAX_SETS = 10;

/**
 * One more set than planned on an exercise. An exercise missing from the plan
 * (alternative machine) starts from the usual number of sets.
 */
export function withExtraSet(
  exercises: readonly { readonly exerciseId: string; readonly sets: number }[],
  exerciseId: string,
  usualSets = 3,
): { exerciseId: string; sets: number }[] {
  if (!exercises.some((e) => e.exerciseId === exerciseId)) {
    return [...exercises, { exerciseId, sets: Math.min(MAX_SETS, usualSets + 1) }];
  }
  return exercises.map((e) =>
    e.exerciseId === exerciseId ? { ...e, sets: Math.min(MAX_SETS, e.sets + 1) } : e,
  );
}
