import { test, expect } from '@playwright/test';

const API = 'http://localhost:6970/api';
const PASSWORD = 'Password123!';
const MANAGEMENT = 'management@mtogo.dk';
const CUSTOMER = 'delivery-customer@mtogo.dk';

const danish = (value) => Number(value).toLocaleString('da-DK');

function card(page, label) {
  return page.getByText(label, { exact: true }).locator('xpath=..');
}

async function logIn(page, email) {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Adgangskode', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Log ind' }).click();
  await expect(page).toHaveURL('/');
  return { Authorization: `Bearer ${await page.evaluate(() => localStorage.getItem('token'))}` };
}

test('management opens the dashboard from the header and sees the three numbers', async ({ page }) => {
  const headers = await logIn(page, MANAGEMENT);
  const response = await page.request.get(`${API}/management/dashboard`, { headers });
  await expect(response).toBeOK();
  const { data } = await response.json();

  await page.getByRole('link', { name: 'Ledelse' }).click();

  await expect(page).toHaveURL('/ledelse');
  await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible();
  await expect(card(page, 'Åbne ordrer')).toContainText(danish(data.openOrders));
  await expect(card(page, 'Ordrer pr. 24 timer')).toContainText(danish(data.ordersPer24Hours));
  await expect(card(page, 'Behandlingstid')).toContainText(
    data.averageProcessingMinutes == null ? 'Ingen leveringer endnu' : `${danish(data.averageProcessingMinutes)} min.`
  );
});

test('the dashboard is shown in English', async ({ page }) => {
  await logIn(page, MANAGEMENT);
  await page.getByRole('button', { name: 'Switch to English' }).click();
  await page.goto('/ledelse');

  await expect(page.getByText('Open orders')).toBeVisible();
  await expect(page.getByText('Orders per 24 hours')).toBeVisible();
  await expect(page.getByText('Processing time')).toBeVisible();
});

test('a customer has no management link and cannot open the dashboard', async ({ page }) => {
  const headers = await logIn(page, CUSTOMER);

  await expect(page.getByRole('link', { name: 'Ledelse' })).toHaveCount(0);
  await page.goto('/ledelse');
  await expect(page.getByText('Kun ledelsen har adgang til dashboardet.')).toBeVisible();

  const response = await page.request.get(`${API}/management/dashboard`, { headers });
  expect(response.status()).toBe(403);
});
