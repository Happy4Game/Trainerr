import { expect, test, type Page } from '@playwright/test';
import { skipOnboarding } from './helpers';

async function star(page: Page, search: string, name: string) {
  await page.getByRole('searchbox').fill(search);
  await page.getByRole('button', { name: `Ajouter ${name} à mes machines` }).click();
  await expect(page.getByRole('button', { name: `Retirer ${name} de mes machines` })).toBeVisible();
}

/** A session whose only machine is over at once (a discomfort ends it): the "all done" card. */
async function machinesDone(page: Page) {
  // A tap right after a closing menu can be lost in Ionic's redraw: tapped again until it opens.
  const start = page.getByRole('button', { name: 'Commencer la séance' });
  await expect(async () => {
    await page.getByRole('tab', { name: 'Séance' }).click({ timeout: 1000 });
    await expect(start).toBeVisible({ timeout: 1000 });
  }).toPass();
  await start.click();
  await expect(page.getByRole('region', { name: 'Développé épaules machine' })).toBeVisible();
  await page.getByRole('button', { name: /^(Série faite|Non, ça va)$/ }).click();
  await page.getByRole('button', { name: 'Ça tire' }).click();
  await page.getByRole('button', { name: "Avant de l'épaule" }).click();
  await page.getByRole('button', { name: 'Valider' }).click();
  await page.getByRole('button', { name: 'Compris' }).click();
  await expect(page.getByText('Tous les exercices sont faits. Bravo !')).toBeVisible();
}

async function setUp(page: Page) {
  await skipOnboarding(page);
  await expect(page.getByRole('status')).toHaveText(/\d+ exercices/, { timeout: 20_000 });
  await star(page, 'shoulder press', 'Développé épaules machine');
  await star(page, 'pec deck', 'Écarté à la machine');
}

const offer = (page: Page) => page.getByRole('region', { name: 'Abdos de fin de séance' });

test('once the machines are done, the planned abs circuit comes before "Finish"', async ({
  page,
}) => {
  await page.clock.install();
  await setUp(page);
  await machinesDone(page);

  // The planned program starts with circuit A, level 1.
  await expect(offer(page)).toBeVisible();
  await expect(offer(page).getByText('Circuit A, niveau 1')).toBeVisible();
  await expect(offer(page).getByText('Crunch croisé', { exact: true })).toBeVisible();
  await expect(offer(page).getByText('Planche latérale')).toBeVisible();
  await expect(offer(page).getByText('Gainage planche', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Terminer la séance' })).toBeVisible();

  await offer(page).getByRole('button', { name: 'Commencer les abdos' }).click();
  const crunch = page.getByRole('region', { name: 'Crunch croisé', exact: true });
  await expect(crunch).toBeVisible();
  await page.getByRole('button', { name: /^(Série faite|Non, ça va)$/ }).click();
  await expect(page.getByText('Série 2 sur 3')).toBeVisible();

  // Only the abs are left: the session waits for their length on top of the 10 minutes.
  await page.clock.fastForward('10:30');
  await expect(page.getByRole('button', { name: 'Terminer la séance' })).toBeVisible();
  await page.clock.fastForward('14:00');
  await expect(page.getByText(/Séance clôturée automatiquement/)).toBeVisible();
});

test('"Not today" leaves the abs aside, and the session closes as usual', async ({ page }) => {
  await page.clock.install();
  await setUp(page);
  await machinesDone(page);
  await offer(page).getByRole('button', { name: "Pas aujourd'hui" }).click();
  await expect(offer(page)).toHaveCount(0);
  await page.clock.fastForward('10:30');
  await expect(page.getByText(/Séance clôturée automatiquement après 10 min/)).toBeVisible();
});

test('the settings choose where the abs come, and the own circuit replaces the planned one', async ({
  page,
}) => {
  await setUp(page);
  await page.goto('/tabs/settings');
  await page.getByRole('link', { name: /^Abdos/ }).click();
  await expect(page.getByText('Prochain circuit : A, niveau 1 sur 5.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Circuit B' })).toContainText('Crunch vélo');

  // The own circuit: the next planned one, changed here.
  await page.getByRole('button', { name: 'Personnaliser' }).click();
  await expect(page.getByRole('heading', { name: 'Mon circuit' })).toBeVisible();
  await page.getByRole('button', { name: 'Une série de plus pour Crunch croisé' }).click();
  await expect(page.getByText(/^4 × 8-10 par côté/)).toBeVisible();
  await page.getByRole('button', { name: 'Enregistrer mon circuit' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Circuit enregistré' })).toBeVisible();

  // Only after the machines: no activation in the warm-up, the circuit at the end.
  await page
    .locator('ion-select')
    .filter({ hasText: /Proposer les abdos/ })
    .click();
  await page.getByRole('radio', { name: 'Après les machines : le circuit' }).click();
  await expect(page.locator('ion-select').filter({ hasText: /Proposer les abdos/ })).toContainText(
    'Après les machines',
  );

  await machinesDone(page);
  await expect(offer(page).getByText('Ton circuit')).toBeVisible();
  await expect(offer(page).getByText(/^4 × 8-10 par côté/)).toBeVisible();

  // Back to the planned program; then never: no offer at all.
  await page.goto('/tabs/settings/core');
  await page.getByRole('button', { name: 'Revenir au programme prévu' }).click();
  await expect(page.getByText('Prochain circuit : A, niveau 1 sur 5.')).toBeVisible();
  await page
    .locator('ion-select')
    .filter({ hasText: /Proposer les abdos/ })
    .click();
  await page.getByRole('radio', { name: 'Jamais' }).click();
  await expect(page.locator('ion-select').filter({ hasText: /Proposer les abdos/ })).toContainText(
    'Jamais',
  );
  // Through the tab bar, not a reload: a reload right away can drop the last write (ADR 0002).
  const done = page.getByText('Tous les exercices sont faits. Bravo !');
  await expect(async () => {
    await page.getByRole('tab', { name: 'Séance' }).click({ timeout: 1000 });
    await expect(done).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(offer(page)).toHaveCount(0);
});

test('the guided warm-up ends with the core activation, slow crunch then side plank', async ({
  page,
}) => {
  await skipOnboarding(page);
  await page.removeLocatorHandler(
    page.getByRole('button', { name: "Passer l'échauffement guidé", exact: true }),
  );
  await expect(page.getByRole('status')).toHaveText(/\d+ exercices/, { timeout: 20_000 });
  await star(page, 'shoulder press', 'Développé épaules machine');
  await page.getByRole('tab', { name: 'Séance' }).click();
  await page.getByRole('button', { name: 'Commencer la séance' }).click();
  const warmup = page.getByRole('region', { name: 'Échauffement articulaire' });
  await expect(warmup.getByText('Mouvement 1 sur 12')).toBeVisible();
  const finish = warmup.getByRole('button', { name: 'Aller à la première machine' });
  await expect(async () => {
    if (await finish.isVisible()) return;
    await warmup.getByRole('button', { name: 'Mouvement suivant' }).click({ timeout: 1000 });
    await expect(finish).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(warmup.getByRole('heading', { name: 'Planche latérale' })).toBeVisible();
  await warmup.getByRole('button', { name: 'Mouvement précédent' }).click();
  await expect(warmup.getByRole('heading', { name: 'Crunch croisé lent' })).toBeVisible();
});
