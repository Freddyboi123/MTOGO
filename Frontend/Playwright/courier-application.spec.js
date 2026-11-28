import { test, expect } from '@playwright/test';

const USER = { email: 'owner@mtogo.dk', password: 'Password123!' };

async function logIn(page) {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(USER.email);
  await page.getByLabel('Adgangskode', { exact: true }).fill(USER.password);
  await page.getByRole('button', { name: 'Log ind' }).click();
  await expect(page).toHaveURL('/');
}

test('the courier application page sends a visitor who is not logged in to login', async ({ page }) => {
  await page.goto('/ansoeg/chauffoer');

  await expect(page).toHaveURL('/login');
});

test('the courier application page opens the driver applications in the profile', async ({ page }) => {
  await logIn(page);

  await page.goto('/ansoeg/chauffoer');

  await expect(page).toHaveURL('/min-profil');
  await expect(page.getByRole('heading', { name: 'Mine ansøgninger' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Driver ansøgninger' })).toHaveAttribute('aria-selected', 'true');
});

test('the restaurant application page still opens the restaurant applications', async ({ page }) => {
  await logIn(page);

  await page.goto('/ansoeg/restaurant');

  await expect(page.getByRole('tab', { name: 'Restaurant ansøgninger' })).toHaveAttribute('aria-selected', 'true');
});
