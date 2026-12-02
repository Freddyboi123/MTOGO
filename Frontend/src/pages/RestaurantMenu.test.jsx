import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RestaurantMenu from './RestaurantMenu';
import { FeatureFlagContext } from '../featureFlags/FeatureFlagContext';
import { BasketContext } from '../basket/BasketContext';
import { fetchMenu, fetchRestaurant, fetchRestaurantRating } from '../utils/api';

vi.mock('../components/SiteHeader', () => ({ default: () => null }));
vi.mock('../components/SiteFooter', () => ({ default: () => null }));
vi.mock('../utils/api', () => ({
  fetchMenu: vi.fn(),
  fetchRestaurant: vi.fn(),
  fetchRestaurantRating: vi.fn()
}));

const basket = {
  basket: { lines: [] },
  total: 0,
  add: vi.fn(),
  increase: vi.fn(),
  decrease: vi.fn(),
  isOtherRestaurant: () => false
};

const rating = {
  restaurantId: 'r1',
  ratingCount: 2,
  averageFoodRating: 4.5,
  averageOverallRating: 4,
  averageAgentRating: 3.5,
  latestComments: [
    { foodRating: 5, overallRating: 4, agentRating: 4, comment: 'Lækker pizza', createdAt: '2026-11-30T18:00:00' }
  ]
};

let container;
let root;

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  fetchRestaurant.mockResolvedValue({ id: 'r1', name: 'Test Pizza', city: 'København' });
  fetchMenu.mockResolvedValue([]);
  fetchRestaurantRating.mockResolvedValue(rating);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

async function render(flags = { ratings: true }) {
  await act(async () =>
    root.render(
      <FeatureFlagContext.Provider value={flags}>
        <BasketContext.Provider value={basket}>
          <MemoryRouter initialEntries={['/restaurant/r1']}>
            <Routes>
              <Route path="/restaurant/:id" element={<RestaurantMenu />} />
            </Routes>
          </MemoryRouter>
        </BasketContext.Provider>
      </FeatureFlagContext.Provider>
    )
  );
}

const section = (label) => container.querySelector(`section[aria-label="${label}"]`);

describe('US-19 ratings on the restaurant page', () => {
  it('shows the average of each of the three ratings and the latest comments', async () => {
    await render();

    expect(fetchRestaurantRating).toHaveBeenCalledWith('r1');
    const summary = section('Bedømmelser');
    expect(summary.textContent).toContain('2 bedømmelser');
    expect(summary.textContent).toContain('4,5 af 5');
    expect(summary.textContent).toContain('4,0 af 5');
    expect(summary.textContent).toContain('3,5 af 5');
    expect(section('Hvad siger kunderne').textContent).toContain('Lækker pizza');
  });

  it('still shows the restaurant when the ratings can not be fetched', async () => {
    fetchRestaurantRating.mockRejectedValue(new Error('down'));

    await render();

    expect(container.querySelector('h1').textContent).toBe('Test Pizza');
    expect(section('Bedømmelser')).toBeNull();
    expect(section('Hvad siger kunderne')).toBeNull();
  });

  it('shows no ratings and does not fetch them when the ratings flag is off', async () => {
    await render({ ratings: false });

    expect(fetchRestaurantRating).not.toHaveBeenCalled();
    expect(container.querySelector('h1').textContent).toBe('Test Pizza');
    expect(section('Bedømmelser')).toBeNull();
  });
});
