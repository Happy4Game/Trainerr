import { describe, expect, it } from 'vitest';
import { CORE_ACTIVATION } from '@/domain/coreProgram';
import { guidedWarmup, warmupMinutes } from '@/domain/guidedWarmup';

describe('guided joint warm-up', () => {
  it('covers the whole body, head to toe', () => {
    const ids = guidedWarmup().map((s) => s.id);
    expect(ids[0]).toBe('neckNods');
    expect(ids.at(-1)).toBe('ankleCircles');
    expect(ids).toEqual(
      expect.arrayContaining(['armCircles', 'wristCircles', 'catCow', 'hipCircles', 'legSwings']),
    );
  });

  it('stays short: about 5 minutes, one countdown per move', () => {
    const steps = guidedWarmup();
    expect(steps.every((s) => s.seconds > 0 && s.seconds <= 30)).toBe(true);
    expect(warmupMinutes(steps)).toBeGreaterThanOrEqual(4);
    expect(warmupMinutes(steps)).toBeLessThanOrEqual(5);
  });

  it('ends with the core activation when asked, after the joints', () => {
    const steps = guidedWarmup({ coreActivation: true });
    expect(steps.slice(0, -2)).toEqual(guidedWarmup());
    expect(steps.slice(-2)).toEqual(CORE_ACTIVATION);
    expect(guidedWarmup({ coreActivation: false })).toEqual(guidedWarmup());
    expect(warmupMinutes(steps)).toBeLessThanOrEqual(7);
  });
});
