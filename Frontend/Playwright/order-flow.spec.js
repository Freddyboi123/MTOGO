import { test, expect } from '@playwright/test';

const API = 'http://localhost:6970/api';
const PASSWORD = 'Password123!';
const OWNER = 'owner@mtogo.dk';
const RESTAURANT = 'Mamma Mia Pizza';

async function logIn(page, email) {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Adgangskode', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Log ind' }).click();
  await expect(page).toHaveURL('/');
}

async function freshCustomer(request) {
  const response = await request.post(`${API}/test-fixtures/user`);
  expect(response.status()).toBe(201);
  return (await response.json()).email;
}

async function restaurantId(request, name) {
  const response = await request.get(`${API}/restaurants`);
  const { data } = await response.json();
  return data.data.find((restaurant) => restaurant.name === name).id;
}

async function customerOrders(request, email) {
  const login = await request.post(`${API}/users/auth/login`, { data: { email, password: PASSWORD } });
  await expect(login).toBeOK();
  const { token } = await login.json();
  const response = await request.get(`${API}/orders/mine`, { headers: { Authorization: `Bearer ${token}` } });
  await expect(response).toBeOK();
  return (await response.json()).data;
}

async function fillBasket(page, id) {
  await page.goto(`/restaurant/${id}`);
  await page.getByRole('button', { name: 'Tilføj Margherita' }).click();
  await page.getByRole('button', { name: 'Flere' }).click();
  await expect(page.getByText('2 × Margherita')).toBeVisible();
  await page.getByRole('link', { name: /Gå til betaling/ }).click();
  await expect(page).toHaveURL('/betaling');
}

test('a customer orders and pays, the restaurant prepares the order and the customer follows the status', async ({ page, browser, request }) => {
  const email = await freshCustomer(request);
  const id = await restaurantId(request, RESTAURANT);
  const street = `Ordrevej ${Date.now()}`;

  await logIn(page, email);
  await fillBasket(page, id);
  await page.getByLabel('Adresse', { exact: true }).fill(street);
  await page.getByLabel('Postnummer', { exact: true }).fill('2200');
  await page.getByLabel('By', { exact: true }).fill('København N');
  await page.getByRole('button', { name: 'Betal og bestil · 178 kr.' }).click();

  await expect(page.getByRole('heading', { name: 'Tak for din bestilling.' })).toBeVisible();
  await expect(page.getByText('Restauranten har modtaget din ordre.')).toBeVisible();
  const [order] = await customerOrders(request, email);
  expect(order).toMatchObject({ restaurantName: RESTAURANT, status: 'RECEIVED', total: 178 });
  expect(order.lines).toEqual([expect.objectContaining({ itemName: 'Margherita', quantity: 2 })]);
  await expect(page.getByText(order.id)).toBeVisible();

  const restaurant = await (await browser.newContext()).newPage();
  await logIn(restaurant, OWNER);
  await restaurant.goto(`/restaurantpanel/${id}/ordrer`);
  const row = restaurant.getByRole('row', { name: new RegExp(street) });
  await expect(row).toContainText('2 × Margherita');
  await expect(row).toContainText('178 kr.');
  await expect(row).toContainText('Ny ordre');

  await row.getByRole('button', { name: 'Start tilberedning' }).click();
  await expect(row).toContainText('Tilberedes');
  await row.getByRole('button', { name: 'Klar til afhentning' }).click();
  await expect(row.getByRole('button')).toHaveCount(0);
  await expect(row).toContainText('Klar til afhentning');

  await restaurant.reload();
  await expect(restaurant.getByRole('row', { name: new RegExp(street) })).toContainText('Klar til afhentning');

  await page.goto('/min-profil');
  await page.getByRole('button', { name: 'Ordrehistorik' }).click();
  await expect(page.getByRole('row', { name: new RegExp(RESTAURANT) })).toContainText('Klar til afhentning');
  expect((await customerOrders(request, email))[0].status).toBe('READY_FOR_PICKUP');
});

test('an order without an address is not sent', async ({ page, request }) => {
  const email = await freshCustomer(request);
  const id = await restaurantId(request, RESTAURANT);

  await logIn(page, email);
  await fillBasket(page, id);
  await page.getByRole('button', { name: /Betal og bestil/ }).click();

  await expect(page.getByText('Udfyld adresse, postnummer og by.')).toBeVisible();
  expect(await customerOrders(request, email)).toEqual([]);
});
