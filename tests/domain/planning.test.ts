import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { addDays, timeToMinutes } from '@/domain/dates';
import {
  dueTemplate,
  nextTemplate,
  planFromToday,
  planWeek,
  type PlanningInput,
  type WeeklySlot,
} from '@/domain/planning';
import { rotationFor } from '@/domain/trainingModels';

const weekStart = '2026-10-26'; // Monday
const everyEvening: WeeklySlot[] = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
  weekday,
  start: '19:00',
  end: '22:00',
}));

function input(overrides: Partial<PlanningInput> = {}): PlanningInput {
  return {
    weekStart,
    rotation: rotationFor('ppl'),
    sessionsPerWeek: 6,
    sessionMinutes: 60,
    freeSlots: everyEvening,
    blockedSlots: [],
    otherSports: [],
    ...overrides,
  };
}

describe('next session (continuous rotation)', () => {
  const ppl = rotationFor('ppl');

  it('follows the last session done, not the calendar', () => {
    expect(nextTemplate(ppl, 'pushA').id).toBe('pullA');
    expect(nextTemplate(ppl, 'legsB').id).toBe('pushA');
  });

  it('starts at the beginning without history, or with an unknown template', () => {
    expect(nextTemplate(ppl, undefined).id).toBe('pushA');
    expect(nextTemplate(ppl, 'upperA').id).toBe('pushA');
  });
});

describe('next session chosen by the user', () => {
  const ppl = rotationFor('ppl');
  const last = { id: 's1', templateId: 'pushA' };

  it('starts the rotation where the user wants', () => {
    expect(dueTemplate(ppl, undefined, { templateId: 'legsA' }).id).toBe('legsA');
    expect(dueTemplate(ppl, last, { templateId: 'legsA', afterSessionId: 's1' }).id).toBe('legsA');
  });

  it('the choice ends once a session is done: the rotation goes on from it', () => {
    expect(dueTemplate(ppl, last, { templateId: 'legsA' }).id).toBe('pullA');
    expect(dueTemplate(ppl, last, { templateId: 'legsA', afterSessionId: 's0' }).id).toBe('pullA');
  });

  it('ignores a session that is not in the rotation', () => {
    expect(dueTemplate(ppl, last, { templateId: 'upperA', afterSessionId: 's1' }).id).toBe('pullA');
  });
});

describe('the week as it goes', () => {
  const three = (overrides: Partial<PlanningInput> = {}) =>
    planWeek(input({ sessionsPerWeek: 3, lastDoneTemplateId: 'legsB', ...overrides }));
  const [monday, second, third] = three().sessions.map((s) => s.date) as [string, string, string];

  it('a missed session is not lost: the next slot gets it', () => {
    const plan = three({ fromDate: addDays(monday, 1) });
    expect(plan.closedSlots.map((s) => s.date)).toEqual([monday]);
    expect(plan.sessions.map((s) => [s.date, s.templateId])).toEqual([
      [second, 'pushA'],
      [third, 'pullA'],
    ]);
  });

  it('the coming sessions stay in place once one is done', () => {
    const before = three({ fromDate: monday });
    const after = three({
      fromDate: monday,
      lastDoneTemplateId: 'pushA',
      doneDates: [monday],
    });
    expect(after.sessions).toEqual(before.sessions.slice(1));
  });

  it('a session done on a free day counts for the week', () => {
    const plan = three({ fromDate: monday, doneDates: [addDays(monday, 1)] });
    expect(plan.sessions).toHaveLength(2);
    expect(plan.unplaced).toBe(0);
  });

  it('a missed session made up on another day does not cost a later session', () => {
    // Monday missed, made up on Tuesday: Wednesday and Friday stay planned.
    const plan = three({
      fromDate: addDays(monday, 2),
      doneDates: [addDays(monday, 1)],
      lastDoneTemplateId: 'pushA',
    });
    expect(plan.sessions.map((s) => s.date)).toEqual([second, third]);
    expect(plan.closedSlots).toEqual([]);
    expect(plan.unplaced).toBe(0);
  });

  it('a missed session not made up still closes its slot', () => {
    const plan = three({ fromDate: addDays(monday, 2) });
    expect(plan.closedSlots.map((s) => s.date)).toEqual([monday]);
    expect(plan.sessions.map((s) => s.date)).toEqual([second, third]);
  });

  it('can start from the session chosen by the user', () => {
    expect(three({ nextTemplateId: 'legsA' }).sessions.map((s) => s.templateId)).toEqual([
      'legsA',
      'pushB',
      'pullB',
    ]);
  });
});

describe('weekly planning', () => {
  it('generates the spec example: Push A → Legs B, Sunday off', () => {
    const plan = planWeek(input());
    expect(plan.sessions.map((s) => [s.date, s.templateId])).toEqual([
      ['2026-10-26', 'pushA'],
      ['2026-10-27', 'pullA'],
      ['2026-10-28', 'legsA'],
      ['2026-10-29', 'pushB'],
      ['2026-10-30', 'pullB'],
      ['2026-10-31', 'legsB'],
    ]);
    expect(plan.sessions[0]).toMatchObject({ start: '19:00', end: '20:00' });
    expect(plan.unplaced).toBe(0);
  });

  it('continues the rotation from the last session done', () => {
    const plan = planWeek(input({ lastDoneTemplateId: 'pullA', sessionsPerWeek: 3 }));
    expect(plan.sessions.map((s) => s.templateId)).toEqual(['legsA', 'pushB', 'pullB']);
  });

  it('always keeps at least one full rest day', () => {
    const plan = planWeek(input({ sessionsPerWeek: 7 }));
    expect(plan.sessions).toHaveLength(6);
  });

  it('spreads fewer sessions over the week', () => {
    const plan = planWeek(input({ rotation: rotationFor('upperLower'), sessionsPerWeek: 4 }));
    expect(plan.sessions.map((s) => s.weekday)).toEqual([1, 2, 4, 6]);
  });

  it('skips blocked slots and starts after them', () => {
    const plan = planWeek(
      input({
        sessionsPerWeek: 1,
        blockedSlots: [{ weekday: 1, start: '18:00', end: '20:30' }],
      }),
    );
    expect(plan.sessions[0]).toMatchObject({ weekday: 1, start: '20:30', end: '21:30' });
  });

  it('joins slots that touch: a session can run from noon into the afternoon', () => {
    const plan = planWeek(
      input({
        sessionsPerWeek: 1,
        sessionMinutes: 90,
        freeSlots: [
          { weekday: 1, start: '14:00', end: '18:00' },
          { weekday: 1, start: '12:00', end: '14:00' },
        ],
        blockedSlots: [{ weekday: 1, start: '12:00', end: '13:00' }],
      }),
    );
    expect(plan.sessions[0]).toMatchObject({ weekday: 1, start: '13:00', end: '14:30' });
  });

  it('places early-morning sessions', () => {
    const plan = planWeek(
      input({ sessionsPerWeek: 1, freeSlots: [{ weekday: 2, start: '06:00', end: '08:00' }] }),
    );
    expect(plan.sessions[0]).toMatchObject({ weekday: 2, start: '06:00', end: '07:00' });
  });

  it('places late sessions: quiet hours only apply to notifications', () => {
    const plan = planWeek(
      input({
        sessionsPerWeek: 1,
        sessionMinutes: 90,
        freeSlots: [{ weekday: 1, start: '21:00', end: '23:30' }],
      }),
    );
    expect(plan.sessions[0]).toMatchObject({ weekday: 1, start: '21:00', end: '22:30' });
  });

  it('cycling: no Legs on the ride day nor the day after', () => {
    const plan = planWeek(
      input({
        otherSports: [{ sport: 'cycling', slots: [{ weekday: 3, start: '12:00', end: '14:00' }] }],
      }),
    );
    const legsDays = plan.sessions
      .filter((s) => s.templateId.startsWith('legs'))
      .map((s) => s.weekday);
    expect(legsDays).not.toContain(3);
    expect(legsDays).not.toContain(4);
    expect(plan.sessions).toHaveLength(6);
  });

  it('a sport session blocks its own time slot', () => {
    const plan = planWeek(
      input({
        sessionsPerWeek: 1,
        otherSports: [{ sport: 'other', slots: [{ weekday: 1, start: '19:00', end: '21:00' }] }],
      }),
    );
    expect(plan.sessions[0]).toMatchObject({ weekday: 1, start: '21:00' });
  });

  it('combat sports keep Push away from training days', () => {
    const plan = planWeek(
      input({
        sessionsPerWeek: 3,
        otherSports: [{ sport: 'combat', slots: [{ weekday: 1, start: '12:00', end: '13:00' }] }],
      }),
    );
    const pushDays = plan.sessions
      .filter((s) => s.templateId.startsWith('push'))
      .map((s) => s.weekday);
    for (const day of [7, 1, 2]) expect(pushDays).not.toContain(day);
  });

  it('reports sessions that cannot be placed', () => {
    const plan = planWeek(input({ freeSlots: everyEvening.slice(0, 2) }));
    expect(plan.sessions).toHaveLength(2);
    expect(plan.unplaced).toBe(4);
  });

  describe('properties', () => {
    const time = fc.integer({ min: 0, max: 95 }).map((quarter) => quarter * 15);
    const slot = fc
      .record({ weekday: fc.integer({ min: 1, max: 7 }), a: time, b: time })
      .filter(({ a, b }) => a !== b)
      .map(({ weekday, a, b }) => ({
        weekday,
        start: toTime(Math.min(a, b)),
        end: toTime(Math.max(a, b)),
      }));
    const planning = fc.record({
      freeSlots: fc.array(slot, { maxLength: 10 }),
      blockedSlots: fc.array(slot, { maxLength: 6 }),
      sessionsPerWeek: fc.integer({ min: 1, max: 7 }),
      sessionMinutes: fc.constantFrom(30, 45, 60, 90),
    });

    it('never places a session in a blocked slot or outside free time', () => {
      fc.assert(
        fc.property(planning, (p) => {
          const plan = planWeek(input(p));
          for (const session of plan.sessions) {
            const start = timeToMinutes(session.start);
            const end = timeToMinutes(session.end);
            expect(end - start).toBe(p.sessionMinutes);
            for (const blocked of p.blockedSlots.filter((b) => b.weekday === session.weekday)) {
              const overlaps =
                start < timeToMinutes(blocked.end) && timeToMinutes(blocked.start) < end;
              expect(overlaps).toBe(false);
            }
            // Free time all along, possibly over two slots that touch.
            for (let minute = start; minute < end; minute++) {
              const free = p.freeSlots.some(
                (slot) =>
                  slot.weekday === session.weekday &&
                  timeToMinutes(slot.start) <= minute &&
                  minute < timeToMinutes(slot.end),
              );
              expect(free).toBe(true);
            }
          }
          const days = new Set(plan.sessions.map((s) => s.weekday));
          expect(days.size).toBe(plan.sessions.length); // at most one session a day
          expect(days.size).toBeLessThanOrEqual(6); // at least one rest day
        }),
      );
    });
  });
});

function toTime(minutes: number): string {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0');
  const m = String(minutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

describe('planning from today', () => {
  it('next week goes on from the last session of this week', () => {
    const { thisWeek, nextWeek } = planFromToday({
      ...input({ sessionsPerWeek: 3 }),
      today: '2026-10-28',
      nextTemplateId: 'legsA',
    });
    expect(thisWeek.sessions[0]?.templateId).toBe('legsA');
    const last = thisWeek.sessions.at(-1)?.templateId;
    const rotation = rotationFor('ppl').map((t) => t.id);
    expect(nextWeek.sessions[0]?.templateId).toBe(
      rotation[(rotation.indexOf(last as string) + 1) % rotation.length],
    );
    expect(nextWeek.closedSlots).toEqual([]);
  });
});
