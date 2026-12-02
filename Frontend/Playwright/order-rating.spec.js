import { test, expect } from '@playwright/test';

const USER = { email: 'owner@mtogo.dk', password: 'Password123!' };

const ORDER = {
  id: '22222222-2222-2222-2222-222222222222',
  restaurantName: 'Mamma Mia Pizza',
  status: 'DELIVERED',
  total: 200,
  createdAt: '2026-11-26T14:30:00',
  lines: [{ menuItemId: 'a', itemName: 'Margherita', unitPrice: 100, quantity: 2 }]
};

async function openOrder(page, order) {
  await page.route('**/api/orders/mine', (route) => route.fulfill({ json: { data: [order] } }));

  await page.goto('/login');
  await page.getByLabel('E-mail').fill(USER.email);
  await page.getByLabel('Adgangskode', { exact: true }).fill(USER.password);
  await page.getByRole('button', { name: 'Log ind' }).click();
  await expect(page).toHaveURL('/');

  await page.goto('/min-profil');
  await page.getByRole('button', { name: 'Ordrehistorik' }).click();
  await page.getByRole('row', { name: /Mamma Mia Pizza/ }).click();
  return page.getByRole('dialog');
}

test('US-19 the customer rates food, overall experience and courier once after delivery', async ({ page }) => {
  let sentBody = null;
  await page.route(`**/api/orders/${ORDER.id}/feedback`, async (route) => {
    sentBody = route.request().postDataJSON();
    await route.fulfill({
      status: 201,
      json: { message: 'Thank you', data: { orderId: ORDER.id, ...sentBody } }
    });
  });

  const dialog = await openOrder(page, ORDER);
  const send = dialog.getByRole('button', { name: 'Send bedømmelse' });

  await expect(dialog.getByRole('heading', { name: 'Bedøm din ordre' })).toBeVisible();
  await expect(send).toBeDisabled();

  await dialog.getByRole('button', { name: 'Maden: 5 stjerner' }).click();
  await dialog.getByRole('button', { name: 'Samlet oplevelse: 4 stjerner' }).click();
  await dialog.getByRole('button', { name: 'Buddet: 3 stjerner' }).click();
  await dialog.getByLabel('Kommentar (valgfri)').fill('Varm og hurtig');
  await send.click();

  expect(sentBody).toEqual({ foodRating: 5, overallRating: 4, agentRating: 3, comment: 'Varm og hurtig' });
  await expect(dialog.getByRole('heading', { name: 'Din bedømmelse' })).toBeVisible();
  await expect(dialog.getByText('5 af 5')).toBeVisible();
  await expect(dialog.getByText('4 af 5')).toBeVisible();
  await expect(dialog.getByText('3 af 5')).toBeVisible();
  await expect(send).toHaveCount(0);
});

test('#232 a comment with HTML, JavaScript and SQL is sent and shown as plain text', async ({ page }) => {
  const comment = `<img src="x" onerror="window.__ratingXss = true; alert(1)"><script>window.__ratingXss = true</script>'); DROP TABLE feedback; --`;
  const alerts = [];
  page.on('dialog', async (alert) => {
    alerts.push(alert.message());
    await alert.dismiss();
  });

  let sentBody = null;
  await page.route(`**/api/orders/${ORDER.id}/feedback`, async (route) => {
    sentBody = route.request().postDataJSON();
    await route.fulfill({
      status: 201,
      json: { message: 'Thank you', data: { orderId: ORDER.id, ...sentBody } }
    });
  });

  const dialog = await openOrder(page, ORDER);
  await dialog.getByRole('button', { name: 'Maden: 5 stjerner' }).click();
  await dialog.getByRole('button', { name: 'Samlet oplevelse: 5 stjerner' }).click();
  await dialog.getByRole('button', { name: 'Buddet: 5 stjerner' }).click();
  await dialog.getByLabel('Kommentar (valgfri)').fill(comment);
  await dialog.getByRole('button', { name: 'Send bedømmelse' }).click();

  expect(sentBody.comment).toBe(comment);
  const rating = dialog.getByRole('region', { name: 'Din bedømmelse' });
  await expect(rating.getByText(comment, { exact: true })).toBeVisible();
  await expect(rating.locator('img, script')).toHaveCount(0);
  expect(await page.evaluate(() => window.__ratingXss)).toBeUndefined();
  expect(alerts).toEqual([]);
});

test('US-19 an order that is already rated shows the rating and no form', async ({ page }) => {
  const dialog = await openOrder(page, {
    ...ORDER,
    feedback: { orderId: ORDER.id, foodRating: 2, overallRating: 3, agentRating: 4, comment: null }
  });

  await expect(dialog.getByRole('heading', { name: 'Din bedømmelse' })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Send bedømmelse' })).toHaveCount(0);
});

test('US-19 an order that is not delivered yet cannot be rated', async ({ page }) => {
  const dialog = await openOrder(page, { ...ORDER, status: 'OUT_FOR_DELIVERY' });

  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Bedøm din ordre' })).toHaveCount(0);
});
