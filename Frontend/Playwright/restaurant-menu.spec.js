import { test, expect } from '@playwright/test';

const API = 'http://localhost:6970/api';
const OWNER = { email: 'owner@mtogo.dk', password: 'Password123!' };

async function logIn(page) {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(OWNER.email);
  await page.getByLabel('Adgangskode', { exact: true }).fill(OWNER.password);
  await page.getByRole('button', { name: 'Log ind' }).click();
  await expect(page).toHaveURL('/');
}

async function restaurantId(page, name) {
  const res = await page.request.get(`${API}/restaurants`);
  const { data } = await res.json();
  return data.data.find((restaurant) => restaurant.name === name).id;
}

const menuRow = (page, itemName) => page.getByRole('row', { name: new RegExp(itemName) });
const menuCard = (page, itemName) => page.locator('article', { hasText: itemName });

test('the restaurant changes a price and the customer sees the new price', async ({ page }) => {
  const id = await restaurantId(page, 'Mamma Mia Pizza');
  await logIn(page);
  await page.goto(`/restaurantpanel/${id}/menu`);

  await menuRow(page, 'Quattro Formaggi').getByRole('button', { name: 'Rediger' }).click();
  await page.getByLabel('Pris (kr.)').fill('115');
  await page.locator('#menu').getByRole('button', { name: 'Gem ændringer' }).click();

  await expect(page.getByText('Quattro Formaggi er gemt')).toBeVisible();
  await expect(menuRow(page, 'Quattro Formaggi')).toContainText('115 kr.');

  await page.goto(`/restaurant/${id}`);
  await expect(menuCard(page, 'Quattro Formaggi')).toContainText('115 kr.');
});

test('the restaurant marks an item as sold out and the customer sees it', async ({ page }) => {
  const id = await restaurantId(page, 'Mamma Mia Pizza');
  await logIn(page);
  await page.goto(`/restaurantpanel/${id}/menu`);

  await menuRow(page, 'Pepperoni').getByRole('button', { name: 'Marker udsolgt' }).click();
  await expect(menuRow(page, 'Pepperoni')).toContainText('Udsolgt');

  await page.goto(`/restaurant/${id}`);
  await expect(menuCard(page, 'Pepperoni')).toContainText('Udsolgt');

  await page.goto(`/restaurantpanel/${id}/menu`);
  await menuRow(page, 'Pepperoni').getByRole('button', { name: 'Gør aktiv' }).click();
  await expect(menuRow(page, 'Pepperoni')).toContainText('Aktiv');
});

async function tokenFor(request, email, password) {
  const login = await request.post(`${API}/users/auth/login`, { data: { email, password } });
  await expect(login).toBeOK();
  return (await login.json()).token;
}

test('the restaurant deletes an item, customers no longer see it and old orders keep it', async ({ page, request }) => {
  const id = await restaurantId(page, 'Mamma Mia Pizza');
  const itemName = `Slettes ${Date.now()}`;
  const ownerHeaders = { Authorization: `Bearer ${await tokenFor(request, OWNER.email, OWNER.password)}` };

  const menu = await (await request.get(`${API}/restaurant/menu/${id}`)).json();
  const created = await request.post(`${API}/category/${menu.data[0].id}/items`, {
    headers: ownerHeaders,
    data: { name: itemName, price: 42 }
  });
  await expect(created).toBeOK();
  const item = (await created.json()).data;

  const customer = (await (await request.post(`${API}/test-fixtures/user`)).json()).email;
  const customerHeaders = { Authorization: `Bearer ${await tokenFor(request, customer, OWNER.password)}` };
  const order = await request.post(`${API}/orders`, {
    headers: customerHeaders,
    data: {
      restaurantId: id,
      street: 'Slettevej 1',
      postalCode: '2200',
      city: 'København N',
      lines: [{ menuItemId: item.id, quantity: 2 }]
    }
  });
  await expect(order).toBeOK();

  await logIn(page);
  await page.goto(`/restaurantpanel/${id}/menu`);
  const menuSection = page.locator('#menu');
  await menuSection.getByRole('row', { name: new RegExp(itemName) }).getByRole('button', { name: 'Slet' }).click();
  await expect(page.getByRole('dialog')).toContainText('Tidligere ordrer med varen bliver ikke ændret.');
  await page.getByRole('dialog').getByRole('button', { name: 'Slet vare' }).click();

  await expect(page.getByText(`${itemName} er slettet`)).toBeVisible();
  await expect(menuSection.getByRole('row', { name: new RegExp(itemName) })).toHaveCount(0);
  await expect(page.getByRole('cell', { name: `2 × ${itemName}` })).toBeVisible();

  await page.goto(`/restaurant/${id}`);
  await expect(menuCard(page, 'Quattro Formaggi')).toBeVisible();
  await expect(menuCard(page, itemName)).toHaveCount(0);

  const mine = await request.get(`${API}/orders/mine`, { headers: customerHeaders });
  const [saved] = (await mine.json()).data;
  expect(saved.lines).toEqual([expect.objectContaining({ itemName, unitPrice: 42, quantity: 2, menuItemId: null })]);
});
