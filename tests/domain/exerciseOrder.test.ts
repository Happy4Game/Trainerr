import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  movementOf,
  orderIssues,
  recommendedOrder,
  roleOf,
  sameMovement,
} from '@/domain/exerciseOrder';
import type { Exercise } from '@/domain/types';

const bench: Exercise = {
  id: 'bench',
  kind: 'heavyCompound',
  group: 'push',
  equipment: 'barbell',
  primaryMuscles: ['chest'],
  secondaryMuscles: ['triceps', 'frontDelts'],
};
const shoulderPress: Exercise = {
  id: 'press',
  kind: 'machineCompound',
  group: 'push',
  equipment: 'machine',
  primaryMuscles: ['frontDelts'],
  secondaryMuscles: ['triceps'],
};
const pushdown: Exercise = {
  id: 'pushdown',
  kind: 'isolation',
  group: 'push',
  equipment: 'cable',
  primaryMuscles: ['triceps'],
  secondaryMuscles: [],
};
const curl: Exercise = {
  id: 'curl',
  kind: 'isolation',
  group: 'pull',
  equipment: 'dumbbell',
  primaryMuscles: ['biceps'],
  secondaryMuscles: [],
};

describe('exercise order', () => {
  it('gives each kind its place: heavy compound, secondary compound, isolation', () => {
    expect([bench, shoulderPress, pushdown].map(roleOf)).toEqual([
      'mainCompound',
      'secondaryCompound',
      'isolation',
    ]);
  });

  it('flags an isolation done before a compound working the same muscle', () => {
    expect(orderIssues([pushdown, bench])).toEqual([
      { isolationId: 'pushdown', compoundId: 'bench', muscle: 'triceps' },
    ]);
    // Biceps are not worked by the bench press: no issue.
    expect(orderIssues([curl, bench])).toEqual([]);
    expect(orderIssues([bench, shoulderPress, pushdown])).toEqual([]);
  });

  it('puts compounds first and keeps the order within a role', () => {
    expect(recommendedOrder([pushdown, curl, shoulderPress, bench]).map((e) => e.id)).toEqual([
      'bench',
      'press',
      'pushdown',
      'curl',
    ]);
  });

  it('never leaves an order issue after reordering (property)', () => {
    fc.assert(
      fc.property(fc.shuffledSubarray([bench, shoulderPress, pushdown, curl]), (list) => {
        return orderIssues(recommendedOrder(list)).length === 0;
      }),
    );
  });
});

describe('movement of an exercise', () => {
  const press = (id: string, kind: Exercise['kind'] = 'heavyCompound'): Exercise => ({
    ...bench,
    id,
    kind,
  });
  const barbell = press('Barbell_Bench_Press_-_Medium_Grip');
  const dumbbell = press('Dumbbell_Bench_Press');
  const machine = press('Leverage_Chest_Press', 'machineCompound');
  const incline = press('Incline_Dumbbell_Press');
  const decline = press('Decline_Barbell_Bench_Press');
  const dips = press('Dips_-_Chest_Version', 'machineCompound');
  const fly: Exercise = { ...pushdown, id: 'Butterfly', primaryMuscles: ['chest'] };

  it('sees the barbell, dumbbell and machine bench press as one movement', () => {
    expect(sameMovement(barbell, dumbbell)).toBe(true);
    expect(sameMovement(barbell, machine)).toBe(true);
    expect(movementOf(dumbbell)).toBe(movementOf(machine));
  });

  it('keeps the incline, the decline and the dips apart from the flat press', () => {
    expect(sameMovement(barbell, incline)).toBe(false);
    expect(sameMovement(barbell, decline)).toBe(false);
    expect(sameMovement(barbell, dips)).toBe(false);
    expect(sameMovement(incline, decline)).toBe(false);
    expect(sameMovement(incline, press('Barbell_Incline_Bench_Press_-_Medium_Grip'))).toBe(true);
    expect(sameMovement(dips, press('trainerr:assisted-dip'))).toBe(true);
  });

  it('keeps an isolation apart from a compound of the same muscle', () => {
    expect(sameMovement(barbell, fly)).toBe(false);
    expect(sameMovement(fly, { ...fly, id: 'Cable_Crossover' })).toBe(true);
  });

  it('compares all the main muscles, in any order', () => {
    const row: Exercise = {
      ...curl,
      kind: 'machineCompound',
      primaryMuscles: ['upperBack', 'lats'],
    };
    const otherRow: Exercise = { ...row, id: 'cable-row', primaryMuscles: ['lats', 'upperBack'] };
    expect(sameMovement(row, otherRow)).toBe(true);
    expect(sameMovement(row, { ...row, id: 'pulldown', primaryMuscles: ['lats'] })).toBe(false);
  });

  it('never sees an exercise as a repeat of itself or without main muscle', () => {
    expect(sameMovement(barbell, barbell)).toBe(false);
    const none: Exercise = { ...bench, id: 'none', primaryMuscles: [] };
    expect(sameMovement(none, { ...none, id: 'other' })).toBe(false);
  });
});
