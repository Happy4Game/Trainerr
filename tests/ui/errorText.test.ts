import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '@/domain/appError';
import { i18n } from '@/i18n';
import { errorText, shownErrors } from '@/ui/errorText';

describe('error shown to the user', () => {
  afterEach(() => {
    i18n.global.locale.value = 'fr-FR';
    vi.restoreAllMocks();
  });

  it('speaks the language of the app, never the language of the code', () => {
    i18n.global.locale.value = 'en-US';
    expect(errorText(new AppError('wrongPassword'))).toBe('Wrong password, or damaged file.');
    i18n.global.locale.value = 'fr-FR';
    expect(errorText(new AppError('wrongPassword'))).toBe(
      'Mot de passe incorrect, ou fichier abîmé.',
    );
  });

  it('hides a technical message behind a general sentence', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const text = errorText(new Error('SQLITE_CONSTRAINT: FOREIGN KEY constraint failed'));
    expect(text).not.toContain('SQLITE');
    expect(text).toBe(i18n.global.t('errors.unexpected'));
  });
});

describe('a button that says when it fails', () => {
  it('shows the error instead of doing nothing', async () => {
    const shown: string[] = [];
    const run = shownErrors((text) => shown.push(text));
    await run(async () => {
      throw new AppError('wrongPassword');
    })();
    expect(shown).toEqual(['Mot de passe incorrect, ou fichier abîmé.']);
  });

  it('shows nothing when all goes well, and runs once for a double tap', async () => {
    const shown: string[] = [];
    let runs = 0;
    const action = shownErrors((text) => shown.push(text))(async () => {
      runs++;
      await Promise.resolve();
    });
    await Promise.all([action(), action()]);
    expect(runs).toBe(1);
    expect(shown).toEqual([]);
  });
});
