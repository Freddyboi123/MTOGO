import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RestaurantRatingSummary from './RestaurantRatingSummary';
import { formatRating } from './RatingStars';
import { LanguageContext } from '../language/LanguageContext';

let container;
let root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

async function render(rating, language = 'da') {
  await act(async () =>
    root.render(
      <LanguageContext.Provider value={{ language, setLanguage: () => {} }}>
        <RestaurantRatingSummary rating={rating} />
      </LanguageContext.Provider>
    )
  );
}

const field = (label) =>
  [...container.querySelectorAll('dt')].find((dt) => dt.textContent === label)?.nextElementSibling;

const rated = {
  restaurantId: 'r1',
  ratingCount: 12,
  averageFoodRating: 4.3,
  averageOverallRating: 3.7,
  averageAgentRating: 5
};

describe('US-19 restaurant rating summary', () => {
  it('shows the average of each of the three ratings and how many ratings there are', async () => {
    await render(rated);

    expect(container.textContent).toContain('12 bedømmelser');
    expect(field('Maden').textContent).toContain('4,3 af 5');
    expect(field('Samlet oplevelse').textContent).toContain('3,7 af 5');
    expect(field('Buddet').textContent).toContain('5,0 af 5');
  });

  it('shows the averages in English when English is chosen', async () => {
    await render({ ...rated, ratingCount: 1 }, 'en');

    expect(container.textContent).toContain('1 rating');
    expect(field('Food').textContent).toContain('4.3 of 5');
    expect(field('Overall experience').textContent).toContain('3.7 of 5');
    expect(field('Courier').textContent).toContain('5.0 of 5');
  });

  it('says there are no ratings yet when the restaurant has not been rated', async () => {
    await render({ restaurantId: 'r1', ratingCount: 0, latestComments: [] });

    expect(container.textContent).toContain('Ingen bedømmelser endnu');
    expect(container.querySelector('dl')).toBeNull();
  });
});

describe('formatRating', () => {
  it('always shows one decimal in the chosen language', () => {
    expect(formatRating(4, 'da')).toBe('4,0');
    expect(formatRating(4.25, 'en')).toBe('4.3');
  });
});
