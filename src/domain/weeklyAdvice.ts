/**
 * The advice of the week on the Today tab, written in advance and sourced:
 * no AI, nothing leaves the phone. The first rule that fits the history wins;
 * otherwise one of the "Bien débuter" cards, a different one each week.
 */
import { daysBetween, startOfWeek } from './dates';
import { allTrends } from './insights';
import { weeksOnPace } from './stats';
import type { IsoDate, SessionLog } from './types';

/** A week without a session: any activity beats none (WHO 2020). */
export const COMEBACK_DAYS = 7;
/** Weeks in a row at the planned pace worth saying so. */
export const PACE_WEEKS = 3;

export type WeeklyAdvice =
  | { readonly kind: 'comeBack'; readonly days: number }
  | { readonly kind: 'stalled'; readonly exerciseId: string; readonly sessions: number }
  | { readonly kind: 'onPace'; readonly weeks: number }
  | { readonly kind: 'tip'; readonly tipId: string };

/** Sources of each rule, in src/data/content/sources.ts. */
export const ADVICE_SOURCES: Readonly<
  Record<Exclude<WeeklyAdvice['kind'], 'tip'>, readonly string[]>
> = {
  comeBack: ['who2020'],
  stalled: ['acsm2009', 'schoenfeld2017'],
  onPace: [],
};

export function weeklyAdvice(input: {
  readonly sessions: readonly SessionLog[];
  readonly today: IsoDate;
  readonly sessionsPerWeek: number;
  /** Cards to rotate through when no rule fits (sourced ones). */
  readonly tipIds: readonly string[];
}): WeeklyAdvice | undefined {
  const { sessions, today } = input;
  const last = sessions
    .map((s) => s.date)
    .filter((d) => d <= today)
    .sort()
    .at(-1);
  if (last && daysBetween(last, today) >= COMEBACK_DAYS) {
    return { kind: 'comeBack', days: daysBetween(last, today) };
  }
  const stalled = allTrends(sessions, today).find((trend) => trend.verdict === 'stalled');
  if (stalled) {
    return { kind: 'stalled', exerciseId: stalled.exerciseId, sessions: stalled.sessionsSinceBest };
  }
  const pace = weeksOnPace(sessions, input.sessionsPerWeek, today).current;
  if (pace >= PACE_WEEKS) return { kind: 'onPace', weeks: pace };
  if (input.tipIds.length === 0) return undefined;
  // Weeks since a fixed Monday: the card changes every Monday, the same all week.
  const week = Math.floor(daysBetween('2026-01-05', startOfWeek(today)) / 7);
  const index = ((week % input.tipIds.length) + input.tipIds.length) % input.tipIds.length;
  return { kind: 'tip', tipId: input.tipIds[index] as string };
}
