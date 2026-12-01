import { describe, expect, it } from 'vitest';
import { addDays } from '@/domain/dates';
import { ADVICE_SOURCES, weeklyAdvice } from '@/domain/weeklyAdvice';
import type { SessionLog, SetLog } from '@/domain/types';
import { SOURCES } from '@/data/content/sources';
import { TIPS } from '@/data/content/tips';

const set = (exerciseId: string, loadKg: number, reps: number): SetLog => ({
  exerciseId,
  loadKg,
  reps,
  difficulty: 'ok',
});
const session = (date: string, sets: SetLog[]): SessionLog => ({
  id: date,
  date,
  templateId: 'pushA',
  sets,
});
const tipIds = ['frequency', 'protein', 'machines'];
const advise = (sessions: SessionLog[], today: string, sessionsPerWeek = 3) =>
  weeklyAdvice({ sessions, today, sessionsPerWeek, tipIds });

describe('advice of the week', () => {
  it('after a week without a session, invites to come back', () => {
    const sessions = [session('2026-11-20', [set('db-bench', 20, 10)])];
    expect(advise(sessions, '2026-11-27')).toEqual({ kind: 'comeBack', days: 7 });
    expect(advise(sessions, '2026-11-26')?.kind).not.toBe('comeBack');
  });

  it('points at an exercise that has not beaten its best for 3 sessions', () => {
    const sessions = [
      session('2026-11-02', [set('db-bench', 22, 10)]),
      session('2026-11-05', [set('db-bench', 20, 10)]),
      session('2026-11-09', [set('db-bench', 20, 10)]),
      session('2026-11-12', [set('db-bench', 20, 9)]),
    ];
    expect(advise(sessions, '2026-11-13')).toEqual({
      kind: 'stalled',
      exerciseId: 'db-bench',
      sessions: 3,
    });
  });

  it('says so when the planned pace holds for 3 weeks', () => {
    const monday = '2026-11-02';
    const sessions = [0, 1, 2].flatMap((w) =>
      [0, 2, 4].map((d, i) =>
        session(addDays(monday, w * 7 + d), [set('db-bench', 20 + w * 3 + i, 10)]),
      ),
    );
    expect(advise(sessions, '2026-11-23')).toEqual({ kind: 'onPace', weeks: 3 });
  });

  it('otherwise shows a card, the same all week and another the week after', () => {
    expect(advise([], '2026-11-30')).toEqual(advise([], '2026-12-06'));
    expect(advise([], '2026-12-07')).not.toEqual(advise([], '2026-12-06'));
    const seen = new Set(
      [0, 7, 14].map((d) => {
        const a = advise([], addDays('2026-11-30', d));
        return a?.kind === 'tip' ? a.tipId : '';
      }),
    );
    expect(seen).toEqual(new Set(tipIds));
  });

  it('gives nothing without a rule nor a card', () => {
    expect(
      weeklyAdvice({ sessions: [], today: '2026-11-30', sessionsPerWeek: 3, tipIds: [] }),
    ).toBe(undefined);
  });

  it('works for dates before the reference Monday', () => {
    expect(advise([], '2025-06-04')?.kind).toBe('tip');
  });

  it('cites sources that exist', () => {
    const ids = new Set(SOURCES.map((s) => s.id));
    for (const sourceIds of Object.values(ADVICE_SOURCES)) {
      for (const id of sourceIds) expect(ids).toContain(id);
    }
  });
});

describe('"Bien débuter" cards', () => {
  it('marked as sourced, always cite at least one source', () => {
    for (const tip of TIPS.filter((t) => t.status === 'sourced')) {
      expect(tip.sourceIds.length, tip.id).toBeGreaterThan(0);
    }
  });

  it('cite sources that exist', () => {
    const ids = new Set(SOURCES.map((s) => s.id));
    for (const tip of TIPS) for (const id of tip.sourceIds) expect(ids).toContain(id);
  });

  it('make a FAQ of about twenty questions', () => {
    expect(TIPS.length).toBeGreaterThanOrEqual(20);
  });
});
