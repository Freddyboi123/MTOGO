import { test, expect } from '@playwright/test';

const API = 'http://localhost:6970/api';
const PASSWORD = 'Password123!';
const COURIER = 'delivery-courier@mtogo.dk';

async function login(page) {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(COURIER);
  await page.getByLabel('Adgangskode', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Log ind' }).click();
  await expect(page).toHaveURL('/');
  return { Authorization: `Bearer ${await page.evaluate(() => localStorage.getItem('token'))}` };
}

async function completeDelivery(request, headers) {
  const fixture = await request.post(`${API}/test-fixtures/delivery`, { headers });
  expect(fixture.status()).toBe(201);
  const { orderId } = await fixture.json();
  for (const action of ['start', 'pickup', 'deliver']) {
    const response = await request.post(`${API}/deliveries/${orderId}/${action}`, { headers });
    await expect(response).toBeOK();
  }
  return orderId;
}

const kroner = (amount) => Number(amount).toFixed(2).replace('.', ',');

function isDanishEarlyOrLate() {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Copenhagen', hour: 'numeric', hourCycle: 'h23' }).format(new Date()));
  return hour < 8 || hour >= 22;
}

test('the courier sees each bonus of the month with date, order number, amount and reason, and the total', async ({ page, request }) => {
  const headers = await login(page);
  const orderId = await completeDelivery(request, headers);
  const amount = isDanishEarlyOrLate() ? 10.71 : 0.71;
  const orderNumber = orderId.slice(0, 8).toUpperCase();

  const response = await request.get(`${API}/deliveries/bonuses`, { headers });
  await expect(response).toBeOK();
  const { data } = await response.json();
  const bonus = data.bonuses.find((item) => item.orderId === orderId);
  expect(bonus).toMatchObject({ orderNumber, amount, reason: 'ORDER_SHARE' });
  expect(bonus.deliveredAt).toBeTruthy();

  await page.goto('/chauffoerpanel/indtjening');
  await expect(page.getByRole('heading', { name: 'Mine bonusser' })).toBeVisible();

  const row = page.getByRole('row', { name: new RegExp(orderNumber) });
  await expect(row).toContainText(`#${orderNumber}`);
  await expect(row).toContainText(kroner(amount));
  await expect(row).toContainText('1 % af ordrens værdi uden moms');
  await expect(row.getByRole('cell').first()).not.toHaveText('Ikke angivet');

  await expect(page.getByText(/Bonus i alt for/)).toBeVisible();
  await expect(page.getByText(kroner(data.total), { exact: false }).first()).toBeVisible();
  await expect(page.getByText(`${data.bonuses.length} ${data.bonuses.length === 1 ? 'leverance' : 'leverancer'} med bonus`)).toBeVisible();
});

test('the courier can look at an earlier month without bonuses', async ({ page }) => {
  await login(page);
  await page.goto('/chauffoerpanel/indtjening');
  await expect(page.getByRole('button', { name: 'Næste måned →' })).toBeDisabled();

  await page.getByRole('button', { name: '← Forrige måned' }).click();

  await expect(page.getByText(/Du har ingen bonusser i/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Næste måned →' })).toBeEnabled();
});

test('only delivery agents can read bonuses', async ({ request }) => {
  const login = await request.post(`${API}/users/auth/login`, { data: { email: 'owner@mtogo.dk', password: PASSWORD } });
  const { token } = await login.json();

  const response = await request.get(`${API}/deliveries/bonuses`, { headers: { Authorization: `Bearer ${token}` } });

  expect(response.ok()).toBe(false);
});
