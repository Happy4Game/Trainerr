import { useI18n } from 'vue-i18n';
import type { SessionLine } from '@/domain/presets';

/**
 * Sets, reps and rest of one exercise as the screens write them:
 * "3 × 8–12 · repos 1 min 30", "3 × 20–30 s", "3 × 8–10 par côté".
 */
export function useLineText() {
  const { t, n } = useI18n();

  function restText(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    if (m === 0) return t('presets.rest.seconds', { s });
    return s === 0 ? t('presets.rest.minutes', { m }) : t('presets.rest.minutesSeconds', { m, s });
  }

  function repsText(line: Pick<SessionLine, 'reps' | 'timed' | 'perSide'>): string {
    const range =
      line.reps.min === line.reps.max
        ? n(line.reps.min)
        : t('presets.repsRange', { min: n(line.reps.min), max: n(line.reps.max) });
    if (line.timed) {
      return t(line.perSide ? 'presets.secondsPerSide' : 'presets.seconds', { reps: range });
    }
    return line.perSide ? t('presets.perSide', { reps: range }) : range;
  }

  const lineText = (line: SessionLine): string =>
    t('presets.line', { sets: line.sets, reps: repsText(line), rest: restText(line.restSeconds) });

  return { restText, repsText, lineText };
}
