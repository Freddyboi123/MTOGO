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

async function customerToken(request, email) {
  const login = await request.post(`${API}/users/auth/login`, { data: { email, password: PASSWORD } });
  await expect(login).toBeOK();
  return (await login.json()).token;
}

async function customerOrders(request, email) {
  const token = await customerToken(request, email);
  const response = await request.get(`${API}/orders/mine`, { headers: { Authorization: `Bearer ${token}` } });
  await expect(response).toBeOK();
  return (await response.json()).data;
}

async function mockAddressService(page, streetName) {
  await page.route('https://photon.komoot.io/**', async (route) => {
    const q = new URL(route.request().url()).searchParams.get('q');
    const properties = { countrycode: 'DK', postcode: '2200', city: 'København N' };
    const feature = /\s\d+$/.test(q)
      ? { properties: { ...properties, street: streetName, housenumber: '7', type: 'house' } }
      : { properties: { ...properties, name: streetName, type: 'street' } };
    await route.fulfill({ json: { features: [{ type: 'Feature', ...feature }] } });
  });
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
  const streetName = `Ordrevej${Date.now()}`;
  const street = `${streetName} 7`;

  await mockAddressService(page, streetName);
  await logIn(page, email);
  await fillBasket(page, id);
  await page.getByLabel('Adresse', { exact: true }).fill(street);
  await page.getByRole('option', { name: `${street}, 2200 København N` }).click();
  await expect(page.getByLabel('Postnummer', { exact: true })).toHaveValue('2200');
  await expect(page.getByLabel('By', { exact: true })).toHaveValue('København N');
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

  await expect(page.getByText('Vælg en adresse med husnummer fra forslagene.')).toBeVisible();
  expect(await customerOrders(request, email)).toEqual([]);
});

test('the saved address is filled in at checkout and the order is delivered there', async ({ page, request }) => {
  const email = await freshCustomer(request);
  const id = await restaurantId(request, RESTAURANT);
  const token = await customerToken(request, email);
  const saved = await request.patch(`${API}/users/profile`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { street: 'Bytoften 1', postal_code: '2650', city: 'Hvidovre' }
  });
  await expect(saved).toBeOK();

  await logIn(page, email);
  await fillBasket(page, id);

  await expect(page.getByLabel('Adresse', { exact: true })).toHaveValue('Bytoften 1, 2650 Hvidovre');
  await expect(page.getByLabel('Postnummer', { exact: true })).toHaveValue('2650');
  await expect(page.getByText('Vi har udfyldt din gemte adresse.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: /Betal og bestil/ }).click();

  await expect(page.getByRole('heading', { name: 'Tak for din bestilling.' })).toBeVisible();
  const [order] = await customerOrders(request, email);
  expect(order).toMatchObject({ street: 'Bytoften 1', postalCode: '2650', city: 'Hvidovre' });
});

test('a typed address without a house number cannot be ordered to', async ({ page, request }) => {
  const email = await freshCustomer(request);
  const id = await restaurantId(request, RESTAURANT);

  await mockAddressService(page, 'Husnummervej');
  await logIn(page, email);
  await fillBasket(page, id);
  await page.getByLabel('Adresse', { exact: true }).fill('Husnummervej');
  await page.getByRole('option', { name: 'Husnummervej, 2200 København N' }).click();
  await expect(page.getByLabel('Adresse', { exact: true })).toHaveValue('Husnummervej, 2200 København N');
  await expect(page.getByText('Adressen mangler et husnummer. Skriv husnummeret efter vejnavnet.')).toBeVisible();
  await expect(page.getByLabel('Postnummer', { exact: true })).toHaveValue('');
  await page.getByRole('button', { name: /Betal og bestil/ }).click();

  await expect(page.getByText('Vælg en adresse med husnummer fra forslagene.')).toBeVisible();
  expect(await customerOrders(request, email)).toEqual([]);
});
