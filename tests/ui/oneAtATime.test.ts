import { describe, expect, it } from 'vitest';
import { oneAtATime } from '@/ui/oneAtATime';

const later = () => new Promise<void>((resolve) => setTimeout(resolve, 5));

describe('oneAtATime', () => {
  it('ignores a second call while the first one runs (double tap)', async () => {
    const guard = oneAtATime();
    let runs = 0;
    const save = guard(async () => {
      runs += 1;
      await later();
    });
    await Promise.all([save(), save()]);
    expect(runs).toBe(1);
  });

  it('runs again once the first call is over', async () => {
    const guard = oneAtATime();
    let runs = 0;
    const save = guard(async () => {
      runs += 1;
      await later();
    });
    await save();
    await save();
    expect(runs).toBe(2);
  });

  it('shares the lock between the actions of a group', async () => {
    const guard = oneAtATime();
    const calls: string[] = [];
    const a = guard(async () => {
      calls.push('a');
      await later();
    });
    const b = guard(async () => {
      calls.push('b');
    });
    await Promise.all([a(), b()]);
    expect(calls).toEqual(['a']);
  });

  it('frees the lock when the action fails, and lets the error through', async () => {
    const guard = oneAtATime();
    let runs = 0;
    const flaky = guard(async () => {
      runs += 1;
      if (runs === 1) throw new Error('database busy');
    });
    await expect(flaky()).rejects.toThrow('database busy');
    await flaky();
    expect(runs).toBe(2);
  });

  it('passes the arguments through', async () => {
    const guard = oneAtATime();
    const seen: number[] = [];
    const add = guard(async (n: number) => {
      seen.push(n);
    });
    await add(3);
    expect(seen).toEqual([3]);
  });
});
