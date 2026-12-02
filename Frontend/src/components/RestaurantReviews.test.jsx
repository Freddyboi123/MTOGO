import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RestaurantReviews from './RestaurantReviews';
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

async function render(comments, language = 'da') {
  await act(async () =>
    root.render(
      <LanguageContext.Provider value={{ language, setLanguage: () => {} }}>
        <RestaurantReviews comments={comments} />
      </LanguageContext.Provider>
    )
  );
}

const comments = [
  { foodRating: 5, overallRating: 4, agentRating: 3, comment: 'Lækker pizza', createdAt: '2026-11-30T18:00:00' },
  { foodRating: 2, overallRating: 2, agentRating: 1, comment: 'Kold mad', createdAt: '2026-11-20T12:00:00' }
];

describe('US-19 restaurant comments', () => {
  it('lists every comment in the order it was given with its ratings and date', async () => {
    await render(comments);

    const items = [...container.querySelectorAll('li')];
    expect(items).toHaveLength(2);
    expect(items[0].textContent).toContain('Lækker pizza');
    expect(items[0].textContent).toContain('5 / 5');
    expect(items[0].querySelector('time').getAttribute('datetime')).toBe('2026-11-30T18:00:00');
    expect(items[0].querySelector('time').textContent).toContain('2026');
    expect(items[1].textContent).toContain('Kold mad');
  });

  it('shows the three rating categories for each comment', async () => {
    await render(comments, 'en');

    const labels = [...container.querySelector('li').querySelectorAll('dt')].map((dt) => dt.textContent);
    expect(labels).toEqual(['Food', 'Overall', 'Courier']);
    expect(container.textContent).toContain('What customers say');
  });

  it('says so when no customer has written a comment', async () => {
    await render([]);

    expect(container.querySelector('li')).toBeNull();
    expect(container.textContent).toContain('Ingen kunder har skrevet en kommentar endnu.');
  });
});
