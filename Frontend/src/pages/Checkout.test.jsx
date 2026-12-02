import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Checkout from './Checkout';
import { BasketContext } from '../basket/BasketContext';
import { getProfile, placeOrder } from '../utils/api';
import { searchAddresses } from '../utils/addresses';

vi.mock('../components/SiteHeader', () => ({ default: () => null }));
vi.mock('../components/SiteFooter', () => ({ default: () => null }));
vi.mock('../utils/api', () => ({
  getProfile: vi.fn(),
  isLoggedIn: () => true,
  placeOrder: vi.fn()
}));
vi.mock('../utils/addresses', async (importOriginal) => ({
  ...(await importOriginal()),
  searchAddresses: vi.fn()
}));

const basket = {
  basket: {
    restaurantId: 'restaurant-1',
    restaurantName: 'Test Pizza',
    lines: [{ menuItemId: 'item-1', name: 'Margherita', price: 89, quantity: 2 }]
  },
  total: 178,
  clear: vi.fn()
};

const saved = { street: 'Nørrebrogade 18', postalCode: '2200', city: 'København N' };

const suggestion = (streetName, number, postalCode, city) => {
  const street = number ? `${streetName} ${number}` : streetName;
  return { street, streetName, hasNumber: Boolean(number), postalCode, city, label: `${street}, ${postalCode} ${city}` };
};

let container;
let root;

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  placeOrder.mockResolvedValue({ data: { id: 'order-1', total: 178 } });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function render() {
  await act(async () =>
    root.render(
      <MemoryRouter>
        <BasketContext.Provider value={basket}>
          <Checkout />
        </BasketContext.Provider>
      </MemoryRouter>
    )
  );
}

const input = (id) => container.querySelector(`#${id}`);
const button = (text) => [...container.querySelectorAll('button')].find((b) => b.textContent.includes(text));
const option = (label) => [...container.querySelectorAll('[role="option"]')].find((o) => o.textContent === label);

async function type(value) {
  const field = input('checkout-street');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  await act(async () => {
    setter.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await act(async () => vi.advanceTimersByTimeAsync(400));
}

async function click(element) {
  await act(async () => element.click());
}

describe('#260 delivery address at checkout', () => {
  it('fills in the saved address and orders to it', async () => {
    getProfile.mockResolvedValue({ data: saved });
    await render();

    expect(input('checkout-street').value).toBe('Nørrebrogade 18, 2200 København N');
    expect(input('checkout-postal').value).toBe('2200');
    expect(input('checkout-city').value).toBe('København N');
    expect(container.textContent).toContain('Vi har udfyldt din gemte adresse.');

    await click(button('Betal og bestil'));

    expect(placeOrder).toHaveBeenCalledWith(expect.objectContaining(saved));
  });

  it('orders to a new address picked from the suggestions', async () => {
    getProfile.mockResolvedValue({ data: saved });
    searchAddresses.mockResolvedValue([suggestion('Bytoften', '12', '2650', 'Hvidovre')]);
    await render();

    await type('Bytoften 12');
    expect(input('checkout-postal').value).toBe('');
    await click(option('Bytoften 12, 2650 Hvidovre'));

    expect(input('checkout-postal').value).toBe('2650');
    expect(input('checkout-city').value).toBe('Hvidovre');

    await click(button('Betal og bestil'));

    expect(placeOrder).toHaveBeenCalledWith(
      expect.objectContaining({ street: 'Bytoften 12', postalCode: '2650', city: 'Hvidovre' })
    );
  });

  it('does not order to a typed address without a house number', async () => {
    getProfile.mockResolvedValue({ data: saved });
    searchAddresses.mockResolvedValue([suggestion('Bytoften', null, '2650', 'Hvidovre')]);
    await render();

    await type('Bytoften');
    await click(option('Bytoften, 2650 Hvidovre'));
    expect(input('checkout-postal').value).toBe('');

    await click(button('Betal og bestil'));

    expect(placeOrder).not.toHaveBeenCalled();
    expect(container.textContent).toContain('Vælg en adresse med husnummer fra forslagene.');
  });

  it('can go back to the saved address after typing another one', async () => {
    getProfile.mockResolvedValue({ data: saved });
    searchAddresses.mockResolvedValue([]);
    await render();

    expect(button('Brug min gemte adresse')).toBeUndefined();
    await type('Andet sted');
    await click(button('Brug min gemte adresse'));

    expect(input('checkout-street').value).toBe('Nørrebrogade 18, 2200 København N');
    expect(input('checkout-postal').value).toBe('2200');
    expect(button('Brug min gemte adresse')).toBeUndefined();
  });

  it('starts empty when the customer has no saved address', async () => {
    getProfile.mockResolvedValue({ data: { street: null, postalCode: null, city: null } });
    await render();

    expect(input('checkout-street').value).toBe('');
    expect(container.textContent).toContain('Søg efter adressen, og vælg et forslag med husnummer.');
    expect(button('Brug min gemte adresse')).toBeUndefined();

    await click(button('Betal og bestil'));

    expect(placeOrder).not.toHaveBeenCalled();
  });
});
