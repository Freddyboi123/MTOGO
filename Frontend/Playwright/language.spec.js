import { test, expect } from '@playwright/test';

async function setLanguageChoice(page, on) {
  await page.route('**/api/features', async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    await route.fulfill({ json: { ...body, data: { ...body.data, languageChoice: on } } });
  });
}

const turnOnLanguageChoice = (page) => setLanguageChoice(page, true);

test('the language switch is hidden while the flag is off', async ({ page }) => {
  await setLanguageChoice(page, false);
  await page.goto('/');

  await expect(page.getByRole('button', { name: 'Switch to English' })).toHaveCount(0);
});

test('the header and footer switch to English and the choice is remembered', async ({ page }) => {
  await turnOnLanguageChoice(page);
  await page.goto('/');

  await page.getByRole('button', { name: 'Switch to English' }).click();

  await expect(page.getByRole('link', { name: 'Become a partner' }).first()).toBeVisible();
  await expect(page.getByText('All rights reserved')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  await page.reload();
  await expect(page.getByRole('link', { name: 'Log in', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Skift til dansk' }).click();
  await expect(page.getByRole('link', { name: 'Log ind', exact: true })).toBeVisible();
});

test('the login and sign up pages are shown in English', async ({ page }) => {
  await turnOnLanguageChoice(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Switch to English' }).click();

  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Good to see you again.' })).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();

  await page.getByRole('link', { name: 'Create an account' }).click();
  await expect(page.getByLabel('Full name')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Create account' })).toBeVisible();
});

test('the front page is shown in English', async ({ page }) => {
  await turnOnLanguageChoice(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Switch to English' }).click();

  await expect(page.getByRole('button', { name: 'Find food nearby' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Local favourites' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'All cuisines' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Italian' })).toBeVisible();
  await expect(page.getByPlaceholder('Search for a restaurant')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Find your next meal' })).toBeVisible();
});

test('the restaurant list and a restaurant menu are shown in English', async ({ page }) => {
  await turnOnLanguageChoice(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Switch to English' }).click();

  await page.goto('/restauranter');
  await expect(page.getByRole('heading', { name: 'Find your next meal' })).toBeVisible();

  await page.getByRole('link', { name: /Mamma Mia Pizza/ }).first().click();
  await expect(page.getByRole('link', { name: '← All restaurants' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your order' })).toBeVisible();
});

test('the profile is shown in English', async ({ page }) => {
  await turnOnLanguageChoice(page);
  await page.goto('/login');
  await page.getByLabel('E-mail').fill('owner@mtogo.dk');
  await page.getByLabel('Adgangskode', { exact: true }).fill('Password123!');
  await page.getByRole('button', { name: 'Log ind' }).click();
  await expect(page).toHaveURL('/');
  await page.getByRole('button', { name: 'Switch to English' }).click();

  await page.goto('/min-profil');
  await expect(page.getByRole('heading', { name: 'My profile' })).toBeVisible();
  await expect(page.getByLabel('First name')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();

  await page.getByRole('button', { name: 'My applications' }).click();
  await expect(page.getByRole('button', { name: '+ New restaurant application' })).toBeVisible();
});

test('the restaurant panel is shown in English', async ({ page }) => {
  await turnOnLanguageChoice(page);
  await page.goto('/login');
  await page.getByLabel('E-mail').fill('owner@mtogo.dk');
  await page.getByLabel('Adgangskode', { exact: true }).fill('Password123!');
  await page.getByRole('button', { name: 'Log ind' }).click();
  await expect(page).toHaveURL('/');
  await page.getByRole('button', { name: 'Switch to English' }).click();

  await page.goto('/min-profil');
  await page.getByRole('button', { name: 'My restaurants' }).click();
  await page.getByRole('link', { name: 'Open restaurant panel →' }).first().click();

  await expect(page.getByRole('heading', { name: 'My restaurant' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Menu & items' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mark sold out' }).first()).toBeVisible();
  await expect(page.getByText('Visible to customers')).toBeVisible();
});

test('the help page is shown in English', async ({ page }) => {
  await turnOnLanguageChoice(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Switch to English' }).click();

  await page.goto('/help');
  await expect(page.getByRole('heading', { name: 'Do you need help?' })).toBeVisible();
  await expect(page.getByText('How do I order?')).toBeVisible();
});
