import { expect, test, type Page } from '@playwright/test';
import { skipGuidedWarmupWhenShown, skipOnboarding } from './helpers';

async function star(page: Page, search: string, name: string) {
  await page.getByRole('searchbox').fill(search);
  await page.getByRole('button', { name: `Ajouter ${name} à mes machines` }).click();
  await expect(page.getByRole('button', { name: `Retirer ${name} de mes machines` })).toBeVisible();
}

test('the session stays the same until I recalculate it, without the same movement twice', async ({
  page,
}) => {
  await skipOnboarding(page);
  await expect(page.getByRole('status')).toHaveText(/\d+ exercices/, { timeout: 20_000 });
  await star(page, 'presse pectoraux', 'Développé couché machine');
  await star(page, 'shoulder press', 'Développé épaules machine');
  await star(page, 'pec deck', 'Écarté à la machine');
  await star(page, 'pushdown', 'Extension triceps à la poulie');
  await star(page, 'élévations latérales', 'Élévations latérales haltères');

  // Started then ended with nothing done: the session of the day stays the next one, its order kept.
  await page.getByRole('tab', { name: 'Séance' }).click();
  await page.getByRole('button', { name: 'Commencer la séance' }).click();
  await skipGuidedWarmupWhenShown(page);
  await page.getByRole('button', { name: 'Terminer la séance' }).click();
  await expect(page.getByRole('button', { name: 'Commencer la séance' })).toBeVisible();

  // A new machine does not change the session by itself.
  await page.getByRole('tab', { name: 'Catalogue' }).click();
  await star(page, 'DC haltères', 'Développé couché haltères');
  await page.getByRole('tab', { name: 'Séance' }).click();
  const day = page.getByRole('region', { name: /^Séance du jour/ });
  await expect(day.getByText('Développé couché machine', { exact: true })).toBeVisible();
  await expect(day.getByText('Développé couché haltères', { exact: true })).toHaveCount(0);

  // Recalculated: the new machine comes in, and never next to the same movement.
  await day.getByRole('button', { name: 'Recalculer la séance' }).click();
  await expect(day.getByText('Développé couché haltères', { exact: true })).toBeVisible();
  await expect(day.getByText('Développé couché machine', { exact: true })).toHaveCount(0);
  await expect(day.getByRole('button', { name: 'Recalculer la séance' })).toHaveCount(0);
});
