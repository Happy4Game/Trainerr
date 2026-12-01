import { AppError } from '@/domain/appError';
import { i18n } from '@/i18n';
import { oneAtATime } from '@/ui/oneAtATime';

/**
 * The sentence shown to the user for an error: its translation when the app
 * knows it, otherwise a general sentence (a raw technical message, from
 * SQLite for instance, would mean nothing to the user).
 */
export function errorText(error: unknown): string {
  const { t } = i18n.global;
  if (error instanceof AppError) return t(`errors.${error.code}`);
  console.error(error);
  return t('errors.unexpected');
}

/**
 * A button's action that says when it fails: the error goes to `show` (a
 * message on screen) instead of only the console. A second tap while it runs
 * does nothing (see oneAtATime).
 */
export function shownErrors(show: (text: string) => void) {
  const once = oneAtATime();
  return <A extends unknown[]>(action: (...args: A) => Promise<void>) =>
    once(async (...args: A) => {
      try {
        await action(...args);
      } catch (error) {
        show(errorText(error));
      }
    });
}
