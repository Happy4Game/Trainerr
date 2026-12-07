import { describe, expect, it } from 'vitest';
import {
  asCoreLine,
  asPlannedLine,
  CORE_ACTIVATION,
  CORE_CIRCUITS,
  CORE_CIRCUIT_IDS,
  MAX_CORE_LEVEL,
  circuitAtLevel,
  circuitMinutes,
  editableCircuit,
  savedCircuit,
  coreLinesFor,
  coreLeft,
  levelReached,
  nextCircuit,
  nextCoreLevel,
  placementHas,
  routineAfterSession,
  type CoreLine,
} from '@/domain/coreProgram';
import type { SetLog } from '@/domain/types';
import { illustrationFor } from '@/data/catalog/exerciseImages';
import source from '@/data/catalog/free-exercise-db.json';

const set = (exerciseId: string, reps: number, extra: Partial<SetLog> = {}): SetLog => ({
  exerciseId,
  loadKg: 0,
  reps,
  difficulty: 'ok',
  ...extra,
});

describe('planned core program', () => {
  it('has three circuits of four exercises, each with its sets, reps and rest', () => {
    expect(CORE_CIRCUIT_IDS).toEqual(['A', 'B', 'C']);
    for (const id of CORE_CIRCUIT_IDS) {
      const lines = CORE_CIRCUITS[id];
      expect(lines).toHaveLength(4);
      for (const line of lines) {
        expect(line.sets).toBeGreaterThan(0);
        expect(line.reps.min).toBeLessThanOrEqual(line.reps.max);
        expect(line.restSeconds).toBeGreaterThan(0);
      }
    }
  });

  it('turns A, B, C then A again, starting with A', () => {
    expect(nextCircuit(undefined)).toBe('A');
    expect(nextCircuit('A')).toBe('B');
    expect(nextCircuit('B')).toBe('C');
    expect(nextCircuit('C')).toBe('A');
  });

  it('adds 2 reps or 5 seconds per level above the first', () => {
    const level1 = circuitAtLevel('A', 1);
    const level3 = circuitAtLevel('A', 3);
    expect(level1).toEqual(CORE_CIRCUITS.A);
    level1.forEach((line, index) => {
      const step = line.timed ? 5 : 2;
      expect(level3[index]?.reps).toEqual({
        min: line.reps.min + 2 * step,
        max: line.reps.max + 2 * step,
      });
      expect(level3[index]?.sets).toBe(line.sets);
    });
  });

  it('keeps the level between 1 and the last one, whole', () => {
    expect(circuitAtLevel('B', 0)).toEqual(circuitAtLevel('B', 1));
    expect(circuitAtLevel('B', -4)).toEqual(circuitAtLevel('B', 1));
    expect(circuitAtLevel('B', 99)).toEqual(circuitAtLevel('B', MAX_CORE_LEVEL));
    expect(circuitAtLevel('B', 2.7)).toEqual(circuitAtLevel('B', 2));
    expect(circuitAtLevel('B', Number.NaN)).toEqual(circuitAtLevel('B', 1));
  });
});

describe('what the session offers', () => {
  it('offers the next circuit at the reached level', () => {
    expect(coreLinesFor({ level: 2, lastCircuit: 'A' })).toEqual({
      circuit: 'B',
      level: 2,
      lines: circuitAtLevel('B', 2),
    });
    expect(coreLinesFor(undefined)).toEqual({
      circuit: 'A',
      level: 1,
      lines: circuitAtLevel('A', 1),
    });
  });

  it('offers the user own circuit instead, with no level', () => {
    const custom: CoreLine[] = [
      { exerciseId: 'Crunches', sets: 4, reps: { min: 20, max: 25 }, restSeconds: 30 },
    ];
    expect(coreLinesFor({ custom, level: 3, lastCircuit: 'B' })).toEqual({ lines: custom });
  });

  it('falls back on the planned program when the own circuit is empty', () => {
    expect(coreLinesFor({ custom: [] }).circuit).toBe('A');
  });

  it('spares the lower back: the leg raise is left out, the rest stays', () => {
    const a = coreLinesFor({}, 'back').lines.map((l) => l.exerciseId);
    expect(a).toEqual(['Cross-Body_Crunch', 'Plank', 'Side_Bridge']);
    const c = coreLinesFor({ lastCircuit: 'B' }, 'back').lines;
    expect(c).toEqual(circuitAtLevel('C', 1));
  });

  it('only floor moves, nothing to set up, each with its Everkinetic drawing but the plank', () => {
    const catalog = new Map(source.exercises.map((e) => [e.id, e]));
    for (const id of CORE_CIRCUIT_IDS) {
      expect(CORE_CIRCUITS[id].map((l) => l.exerciseId)).toContain('Plank');
      for (const line of CORE_CIRCUITS[id]) {
        expect(catalog.get(line.exerciseId)?.equipment).toBe('body only');
        // No free drawing of the front plank: Thibaut chose the muscle map (7 Dec. 2026).
        const source = line.exerciseId === 'Plank' ? undefined : 'Everkinetic';
        expect(illustrationFor(line.exerciseId)?.source).toBe(source);
      }
    }
  });

  it('changes nothing for another spared zone', () => {
    expect(coreLinesFor({}, 'knees').lines).toEqual(circuitAtLevel('A', 1));
  });
});

describe('placement', () => {
  it('reads before, after, both or never, both by default', () => {
    expect(placementHas(undefined, 'before')).toBe(true);
    expect(placementHas(undefined, 'after')).toBe(true);
    expect(placementHas('before', 'after')).toBe(false);
    expect(placementHas('after', 'after')).toBe(true);
    expect(placementHas('after', 'before')).toBe(false);
    expect(placementHas('off', 'before')).toBe(false);
    expect(placementHas('off', 'after')).toBe(false);
  });

  it('activates the core in two gentle moves before the session', () => {
    expect(CORE_ACTIVATION.map((s) => s.id)).toEqual(['crossBodyCrunch', 'sidePlank']);
    const seconds = CORE_ACTIVATION.reduce((total, s) => total + s.seconds, 0);
    expect(seconds).toBeLessThanOrEqual(120);
  });
});

describe('length of a circuit', () => {
  it('counts each set (both sides when per side) and its rest, rounded up', () => {
    const lines: CoreLine[] = [
      { exerciseId: 'Plank', sets: 3, reps: { min: 30, max: 40 }, restSeconds: 60, timed: true },
    ];
    // 3 × (40 s held + 60 s rest) = 300 s
    expect(circuitMinutes(lines)).toBe(5);
    const perSide: CoreLine[] = [
      {
        exerciseId: 'Dead_Bug',
        sets: 1,
        reps: { min: 10, max: 10 },
        restSeconds: 30,
        perSide: true,
      },
    ];
    // 20 reps × 3 s + 30 s = 90 s
    expect(circuitMinutes(perSide)).toBe(2);
  });

  it('is 0 without exercises and about ten minutes for a planned circuit', () => {
    expect(circuitMinutes([])).toBe(0);
    for (const id of CORE_CIRCUIT_IDS) {
      const minutes = circuitMinutes(circuitAtLevel(id, 1));
      expect(minutes).toBeGreaterThanOrEqual(6);
      expect(minutes).toBeLessThanOrEqual(15);
    }
  });
});

describe('level reached', () => {
  const lines: CoreLine[] = [
    { exerciseId: 'Crunches', sets: 2, reps: { min: 12, max: 15 }, restSeconds: 45 },
    { exerciseId: 'Plank', sets: 2, reps: { min: 30, max: 40 }, restSeconds: 45, timed: true },
  ];

  it('is reached when every planned set hits the top of its range', () => {
    const sets = [set('Crunches', 15), set('Crunches', 16), set('Plank', 40), set('Plank', 45)];
    expect(levelReached(lines, sets)).toBe(true);
  });

  it('is not reached with a set short, a set missing or an exercise left', () => {
    expect(
      levelReached(lines, [
        set('Crunches', 15),
        set('Crunches', 14),
        set('Plank', 40),
        set('Plank', 40),
      ]),
    ).toBe(false);
    expect(levelReached(lines, [set('Crunches', 15), set('Plank', 40), set('Plank', 40)])).toBe(
      false,
    );
    expect(levelReached(lines, [set('Crunches', 15), set('Crunches', 15)])).toBe(false);
    expect(levelReached([], [])).toBe(false);
  });

  it('ignores warm-up sets', () => {
    const sets = [
      set('Crunches', 15, { warmup: true }),
      set('Crunches', 15),
      set('Plank', 40),
      set('Plank', 40),
    ];
    expect(levelReached(lines, sets)).toBe(false);
  });

  it('moves up one level at a time, never past the last one', () => {
    expect(nextCoreLevel(1, true)).toBe(2);
    expect(nextCoreLevel(1, false)).toBe(1);
    expect(nextCoreLevel(MAX_CORE_LEVEL, true)).toBe(MAX_CORE_LEVEL);
    expect(nextCoreLevel(undefined, true)).toBe(2);
    expect(nextCoreLevel(undefined, false)).toBe(1);
  });
});

describe('only the core circuit left', () => {
  const queue = (pending: string[], waiting: string[] = []) => ({
    pending,
    waiting: waiting.map((exerciseId) => ({ exerciseId, since: 0 })),
    done: [],
  });

  it('gives the core exercises still to do when nothing else is left', () => {
    expect(coreLeft(queue(['Crunches', 'Plank']), ['Crunches', 'Plank', 'Dead_Bug'])).toEqual([
      'Crunches',
      'Plank',
    ]);
  });

  it('is undefined while a machine is left, waiting, or without circuit', () => {
    expect(coreLeft(queue(['Leg_Press', 'Crunches']), ['Crunches'])).toBeUndefined();
    expect(coreLeft(queue(['Crunches'], ['Leg_Press']), ['Crunches'])).toBeUndefined();
    expect(coreLeft(queue([]), ['Crunches'])).toBeUndefined();
    expect(coreLeft(queue(['Crunches']), [])).toBeUndefined();
  });
});

describe('program after the session', () => {
  const lines = circuitAtLevel('A', 2);
  const topSets = lines.flatMap((l) =>
    Array.from({ length: l.sets }, () => set(l.exerciseId, l.reps.max)),
  );

  it('moves to the next circuit, one level up when every set hit the top', () => {
    expect(
      routineAfterSession({ level: 2, placement: 'after' }, { circuit: 'A', lines }, topSets),
    ).toEqual({ level: 3, placement: 'after', lastCircuit: 'A' });
  });

  it('keeps the level when a set fell short', () => {
    const short = [set('Cross-Body_Crunch', 1), ...topSets.slice(1)];
    expect(routineAfterSession({ level: 2 }, { circuit: 'A', lines }, short)).toEqual({
      level: 2,
      lastCircuit: 'A',
    });
  });

  it('changes nothing without a core set done, or for the user own circuit', () => {
    expect(routineAfterSession({ level: 2 }, { circuit: 'A', lines }, [])).toBeUndefined();
    expect(
      routineAfterSession({ level: 2 }, { circuit: 'A', lines }, [
        set('Crunches', 15, { warmup: true }),
        set('Leg_Press', 12),
      ]),
    ).toBeUndefined();
    expect(routineAfterSession({ level: 2 }, { lines }, topSets)).toBeUndefined();
  });
});

describe('circuit in the session plan', () => {
  it('goes into the plan and back without loss', () => {
    for (const line of [...circuitAtLevel('A', 1), ...circuitAtLevel('B', 3)]) {
      expect(asCoreLine(asPlannedLine(line))).toEqual(line);
    }
    const sidePlank: CoreLine = {
      exerciseId: 'Side_Bridge',
      sets: 2,
      reps: { min: 20, max: 30 },
      restSeconds: 30,
      timed: true,
      perSide: true,
    };
    expect(CORE_CIRCUITS.B).toContainEqual(sidePlank);
    expect(asPlannedLine(sidePlank)).toEqual({
      exerciseId: 'Side_Bridge',
      sets: 2,
      repRange: { min: 20, max: 30 },
      restSeconds: 30,
      timed: true,
      perSide: true,
    });
  });

  it('reads a plan line without its own range or rest with the usual values', () => {
    expect(asCoreLine({ exerciseId: 'Crunches', sets: 2 })).toEqual({
      exerciseId: 'Crunches',
      sets: 2,
      reps: { min: 10, max: 15 },
      restSeconds: 30,
    });
  });
});

describe('own circuit in the editor', () => {
  it('opens in the editor and saves back without loss', () => {
    const lines = circuitAtLevel('B', 2);
    const edited = editableCircuit(lines);
    expect(edited.exerciseIds).toEqual(['Air_Bike', 'Bent-Knee_Hip_Raise', 'Plank', 'Side_Bridge']);
    expect(edited.lines['Side_Bridge']).toEqual({
      sets: 2,
      reps: { min: 25, max: 35 },
      restSeconds: 30,
      timed: true,
      perSide: true,
    });
    expect(savedCircuit(edited.exerciseIds, edited.lines)).toEqual(lines);
  });

  it('keeps an exercise once, and gives a usual line to one added without', () => {
    const line: CoreLine = {
      exerciseId: 'Crunches',
      sets: 3,
      reps: { min: 12, max: 15 },
      restSeconds: 30,
    };
    expect(editableCircuit([line, { ...line, sets: 9 }]).exerciseIds).toEqual(['Crunches']);
    expect(savedCircuit(['Russian_Twist'], {})).toEqual([
      { exerciseId: 'Russian_Twist', sets: 3, reps: { min: 10, max: 15 }, restSeconds: 30 },
    ]);
    expect(savedCircuit([], {})).toEqual([]);
  });
});
