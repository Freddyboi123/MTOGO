import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Restaurants from './Restaurants';
import { FeatureFlagContext } from '../../featureFlags/FeatureFlagContext';
import { fetchRestaurantRatings, fetchRestaurants } from '../../utils/api';

vi.mock('../../components/SiteHeader', () => ({ default: () => null }));
vi.mock('../../components/SiteFooter', () => ({ default: () => null }));
vi.mock('../../utils/api', () => ({
  fetchRestaurants: vi.fn(),
  fetchRestaurantRatings: vi.fn()
}));

const restaurants = [
  { id: 'r1', name: 'Test Pizza', cuisine: 'PIZZA' },
  { id: 'r2', name: 'Ny Sushi', cuisine: 'SUSHI' }
];

let container;
let root;

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  fetchRestaurants.mockResolvedValue(restaurants);
  fetchRestaurantRatings.mockResolvedValue([
    { restaurantId: 'r1', ratingCount: 12, averageFoodRating: 4.5, averageOverallRating: 4.3, averageAgentRating: 4 }
  ]);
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
        <MemoryRouter>
          <Restaurants />
        </MemoryRouter>
      </FeatureFlagContext.Provider>
    )
  );
  // The list is fetched after a short search delay
  await act(async () => new Promise((resolve) => setTimeout(resolve, 300)));
}

const card = (name) => [...container.querySelectorAll('a')].find((link) => link.textContent.includes(name));

describe('US-19 average rating on the restaurant list', () => {
  it('shows the average overall rating and the number of ratings on each rated restaurant', async () => {
    await render();

    expect(card('Test Pizza').textContent).toContain('4,3');
    expect(card('Test Pizza').textContent).toContain('(12 bedømmelser)');
  });

  it('says a restaurant without ratings has none yet', async () => {
    await render();

    expect(card('Ny Sushi').textContent).toContain('Ingen bedømmelser endnu');
  });

  it('still shows the restaurants when the ratings can not be fetched', async () => {
    fetchRestaurantRatings.mockRejectedValue(new Error('down'));

    await render();

    expect(card('Test Pizza')).toBeDefined();
    expect(container.textContent).not.toContain('bedømmelse');
  });

  it('shows no ratings and does not fetch them when the ratings flag is off', async () => {
    await render({ ratings: false });

    expect(fetchRestaurantRatings).not.toHaveBeenCalled();
    expect(card('Test Pizza')).toBeDefined();
    expect(container.textContent).not.toContain('bedømmelse');
  });
});

describe('pagination on the restaurant list', () => {
  const many = Array.from({ length: 11 }, (_, i) => ({ id: `p${i}`, name: `Sted ${i + 1}.` }));
  const button = (label) => [...container.querySelectorAll('button')].find((b) => b.textContent === label);

  it('shows 9 restaurants per page and can move between the pages', async () => {
    fetchRestaurants.mockResolvedValue(many);

    await render();

    expect(container.querySelectorAll('a')).toHaveLength(9);
    expect(button('Forrige').disabled).toBe(true);

    await act(async () => button('Næste').click());

    expect(container.querySelectorAll('a')).toHaveLength(2);
    expect(container.textContent).toContain('Side 2 af 2');
    expect(button('Næste').disabled).toBe(true);

    await act(async () => button('Forrige').click());

    expect(container.querySelectorAll('a')).toHaveLength(9);
  });

  it('shows no pagination when everything fits on one page', async () => {
    await render();

    expect(button('Næste')).toBeUndefined();
  });
});
