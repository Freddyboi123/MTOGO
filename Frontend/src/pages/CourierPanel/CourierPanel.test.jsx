import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CourierPanel from './CourierPanel';
import { FeatureFlagContext } from '../../featureFlags/FeatureFlagContext';
import { LanguageContext } from '../../language/LanguageContext';
import { acceptDelivery, completeDelivery, getAvailableDeliveries, getMyBonuses, getMyDeliveries, pickUpDelivery, startPickupDelivery } from '../../utils/api';

vi.mock('../../components/DashboardLayout', () => ({
  default: ({ children }) => children
}));
vi.mock('../../utils/api', () => ({
  acceptDelivery: vi.fn(),
  completeDelivery: vi.fn(),
  getAvailableDeliveries: vi.fn(),
  getMyBonuses: vi.fn(),
  getMyDeliveries: vi.fn(),
  isLoggedIn: () => Boolean(localStorage.getItem('token')),
  pickUpDelivery: vi.fn(),
  refreshUser: vi.fn(),
  startPickupDelivery: vi.fn()
}));

const assigned = {
  orderId: 'order-1', deliveryId: 'delivery-1', restaurantName: 'Test Pizza',
  deliveryStatus: 'ASSIGNED', orderStatus: 'READY_FOR_PICKUP'
};
const enRoute = { ...assigned, deliveryStatus: 'EN_ROUTE_TO_PICKUP' };
const pickedUp = { ...assigned, deliveryStatus: 'PICKED_UP', orderStatus: 'OUT_FOR_DELIVERY' };
const delivered = { ...pickedUp, deliveryStatus: 'DELIVERED', orderStatus: 'DELIVERED' };

let container;
let root;

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  localStorage.setItem('token', 'test-token');
  localStorage.setItem('user', JSON.stringify({ name: 'Test', roles: ['DELIVERY_AGENT'] }));
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const button = (label) => [...container.querySelectorAll('button')].find((item) => item.textContent === label);
async function click(label) {
  const target = button(label);
  expect(target).toBeDefined();
  await act(async () => target.click());
}
async function render(path = '/chauffoerpanel/ture') {
  await act(async () => root.render(<MemoryRouter initialEntries={[path]}><CourierPanel /></MemoryRouter>));
}

describe('US-11 courier status actions', () => {
  it('shows on the way to pick up first, then pickup, then delivery, and removes only the completed trip', async () => {
    const other = { ...assigned, orderId: 'order-2', deliveryId: 'delivery-2' };
    getMyDeliveries.mockResolvedValue({ data: [assigned, other] });
    startPickupDelivery.mockResolvedValue({ data: enRoute });
    pickUpDelivery.mockResolvedValue({ data: pickedUp });
    completeDelivery.mockResolvedValue({ data: delivered });
    await render();
    await click('Se detaljer');
    expect(button('Markér som afhentet')).toBeUndefined();
    expect(button('Markér som leveret')).toBeUndefined();
    await click('Markér som på vej til afhentning');
    expect(startPickupDelivery).toHaveBeenCalledTimes(1);
    expect(startPickupDelivery).toHaveBeenCalledWith('order-1');
    expect(button('Markér som på vej til afhentning')).toBeUndefined();
    expect(container.textContent).toContain('På vej til afhentning');
    expect(button('Markér som leveret')).toBeUndefined();
    await click('Markér som afhentet');
    expect(pickUpDelivery).toHaveBeenCalledTimes(1);
    expect(pickUpDelivery).toHaveBeenCalledWith('order-1');
    expect(button('Markér som afhentet')).toBeUndefined();
    expect(container.textContent).toContain('På vej');
    await click('Markér som leveret');
    expect(completeDelivery).toHaveBeenCalledTimes(1);
    expect(completeDelivery).toHaveBeenCalledWith('order-1');
    expect(container.querySelectorAll('article')).toHaveLength(1);
    expect(container.textContent).toContain('order-2');
    expect(container.textContent).not.toContain('order-1');
  });

  it('shows the backend notification and keeps the original state after rejected pickup', async () => {
    getMyDeliveries.mockResolvedValue({ data: [assigned] });
    startPickupDelivery.mockResolvedValue({ data: enRoute });
    pickUpDelivery.mockRejectedValue(Object.assign(new Error('Only the assigned delivery agent can update this delivery'), { status: 403 }));
    await render();
    await click('Se detaljer');
    await click('Markér som på vej til afhentning');
    await click('Markér som afhentet');
    expect(container.querySelector('[role="alert"]').textContent).toContain('Only the assigned delivery agent');
    expect(button('Markér som afhentet')).toBeDefined();
    expect(button('Markér som leveret')).toBeUndefined();
    expect(completeDelivery).not.toHaveBeenCalled();
  });

  it('prevents repeat completion while the request is pending and preserves a failed trip', async () => {
    getMyDeliveries.mockResolvedValue({ data: [pickedUp] });
    let reject;
    completeDelivery.mockReturnValue(new Promise((_, failure) => { reject = failure; }));
    await render();
    await click('Se detaljer');
    await click('Markér som leveret');
    expect(button('Opdaterer...').disabled).toBe(true);
    expect(button('Opdater listen').disabled).toBe(true);
    await act(async () => button('Opdaterer...').click());
    expect(completeDelivery).toHaveBeenCalledTimes(1);
    await act(async () => reject(Object.assign(new Error('This delivery cannot be updated from its current status'), { status: 409 })));
    expect(container.querySelector('[role="alert"]').textContent).toContain('cannot be updated');
    expect(container.querySelectorAll('article')).toHaveLength(1);
    expect(button('Markér som leveret').disabled).toBe(false);
  });

  it.each([
    { ...assigned, orderStatus: 'CANCELLED' },
    { ...pickedUp, orderStatus: 'CANCELLED' },
    { ...assigned, orderStatus: 'OUT_FOR_DELIVERY' },
    { ...pickedUp, orderStatus: 'READY_FOR_PICKUP' }
  ])('does not expose status actions for inconsistent or cancelled orders', async (delivery) => {
    getMyDeliveries.mockResolvedValue({ data: [delivery] });
    await render();
    await click('Se detaljer');
    expect(button('Markér som på vej til afhentning')).toBeUndefined();
    expect(button('Markér som afhentet')).toBeUndefined();
    expect(button('Markér som leveret')).toBeUndefined();
    expect(startPickupDelivery).not.toHaveBeenCalled();
    expect(pickUpDelivery).not.toHaveBeenCalled();
    expect(completeDelivery).not.toHaveBeenCalled();
  });

  it('does not expose status actions on an available order', async () => {
    getAvailableDeliveries.mockResolvedValue({ data: [{ ...assigned, deliveryStatus: null }] });
    await render('/chauffoerpanel');
    await click('Se detaljer');
    expect(button('Accepter levering')).toBeDefined();
    expect(button('Markér som på vej til afhentning')).toBeUndefined();
    expect(button('Markér som afhentet')).toBeUndefined();
    expect(button('Markér som leveret')).toBeUndefined();
    expect(acceptDelivery).not.toHaveBeenCalled();
  });
});

function thisMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function lastMonth() {
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

async function renderBonuses(flags = { deliveryBonus: true }, language = 'da') {
  await act(async () => root.render(
    <LanguageContext.Provider value={{ language, setLanguage: () => {} }}>
      <FeatureFlagContext.Provider value={flags}>
        <MemoryRouter initialEntries={['/chauffoerpanel/indtjening']}><CourierPanel /></MemoryRouter>
      </FeatureFlagContext.Provider>
    </LanguageContext.Provider>
  ));
}

describe('US-13 bonus overview', () => {
  const overview = {
    month: thisMonth(),
    total: 14.5,
    bonuses: [
      { orderId: 'order-1', orderNumber: 'AB12CD34', deliveredAt: '2026-11-20T18:30:00', amount: 10, reason: 'ORDER_SHARE' },
      { orderId: 'order-2', orderNumber: 'EF56GH78', deliveredAt: '2026-11-18T12:05:00', amount: 4.5, reason: 'COMMISSION_CAP' }
    ]
  };

  it('shows each bonus with date, order number, amount and reason, and the total for the month', async () => {
    getMyBonuses.mockResolvedValue({ data: overview });
    await renderBonuses();

    expect(getMyBonuses).toHaveBeenCalledWith(thisMonth());
    expect(getMyDeliveries).not.toHaveBeenCalled();
    expect(getAvailableDeliveries).not.toHaveBeenCalled();
    const rows = [...container.querySelectorAll('tbody tr')];
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain('#AB12CD34');
    expect(rows[0].textContent).toContain('20. nov. 2026');
    expect(rows[0].textContent).toContain('10,00');
    expect(rows[0].textContent).toContain('1 % af ordrens værdi uden moms');
    expect(rows[1].textContent).toContain('#EF56GH78');
    expect(rows[1].textContent).toContain('4,50');
    expect(rows[1].textContent).toContain('Loft: halvdelen af kommissionen');
    expect(container.textContent).toContain('Bonus i alt for');
    expect(container.textContent).toContain('14,50');
    expect(container.textContent).toContain('2 leverancer med bonus');
  });

  it('names the extra bonuses next to the reason when the amount includes them', async () => {
    getMyBonuses.mockResolvedValue({ data: { month: thisMonth(), total: 25, bonuses: [
      { orderId: 'order-3', orderNumber: 'IJ90KL12', deliveredAt: '2026-11-21T23:10:00', amount: 25,
        reason: 'ORDER_SHARE', extras: ['TIME_OF_DAY', 'TOP_RATING'] }
    ] } });
    await renderBonuses();

    const row = container.querySelector('tbody tr');
    expect(row.textContent).toContain(
      '1 % af ordrens værdi uden moms + 10 kr for levering før 08:00 eller efter 22:00 + 5 kr for 5 stjerner fra kunden'
    );
  });

  it('names the extra bonuses in English too', async () => {
    getMyBonuses.mockResolvedValue({ data: { month: thisMonth(), total: 15, bonuses: [
      { orderId: 'order-4', orderNumber: 'MN34OP56', deliveredAt: '2026-11-21T12:00:00', amount: 15,
        reason: 'ORDER_SHARE', extras: ['TOP_RATING'] }
    ] } });
    await renderBonuses({ deliveryBonus: true }, 'en');

    expect(container.querySelector('tbody tr').textContent)
      .toContain('1% of the order value excluding VAT + DKK 5 for a 5-star rating from the customer');
  });

  it('goes back to the previous month and cannot go past the current month', async () => {
    getMyBonuses.mockResolvedValue({ data: overview });
    await renderBonuses();
    expect(button('Næste måned →').disabled).toBe(true);

    getMyBonuses.mockResolvedValue({ data: { month: lastMonth(), total: 0, bonuses: [] } });
    await click('← Forrige måned');

    expect(getMyBonuses).toHaveBeenLastCalledWith(lastMonth());
    expect(container.querySelectorAll('tbody tr')).toHaveLength(0);
    expect(container.textContent).toContain('Du har ingen bonusser i');
    expect(button('Næste måned →').disabled).toBe(false);
  });

  it('shows the error from the backend when the bonuses cannot be fetched', async () => {
    getMyBonuses.mockRejectedValue(new Error('Not found'));
    await renderBonuses();

    expect(container.querySelector('[role="alert"]').textContent).toContain('Kunne ikke hente bonusser: Not found');
  });

  it('does not fetch bonuses while the bonus flag is off', async () => {
    await renderBonuses({});

    expect(getMyBonuses).not.toHaveBeenCalled();
    expect(container.textContent).toContain('Bonusser er ikke slået til endnu.');
  });

  it('shows the bonus page in English when English is chosen', async () => {
    getMyBonuses.mockResolvedValue({ data: overview });
    await renderBonuses({ deliveryBonus: true }, 'en');

    expect(container.textContent).toContain('My bonuses');
    expect(container.textContent).toContain('Total bonus for');
    expect(container.textContent).toContain('2 deliveries with a bonus');
    expect(container.textContent).toContain('1% of the order value excluding VAT');
    expect(container.textContent).toContain('Cap: half of the commission');
    expect(button('Next month →').disabled).toBe(true);
  });
});
