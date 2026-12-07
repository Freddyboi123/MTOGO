import { test, expect } from '@playwright/test';

const API = 'http://localhost:6970/api';

async function restaurantId(page, name) {
  const res = await page.request.get(`${API}/restaurants`);
  const { data } = await res.json();
  return data.data.find((restaurant) => restaurant.name === name).id;
}

function ratingOf(id) {
  return {
    restaurantId: id,
    ratingCount: 3,
    averageFoodRating: 4.7,
    averageOverallRating: 4.3,
    averageAgentRating: 3.7,
    latestComments: [
      { foodRating: 5, overallRating: 5, agentRating: 4, comment: 'Den bedste pizza i byen', createdAt: '2026-11-30T18:00:00' },
      { foodRating: 4, overallRating: 3, agentRating: 3, comment: 'Lidt kold', createdAt: '2026-11-20T12:00:00' }
    ]
  };
}

test('US-19 the restaurant list shows the average rating of a rated restaurant', async ({ page }) => {
  const id = await restaurantId(page, 'Mamma Mia Pizza');
  const { latestComments, ...summary } = ratingOf(id);
  await page.route('**/api/restaurants/ratings', (route) => route.fulfill({ json: { data: [summary] } }));

  await page.goto('/restauranter');

  const card = page.getByRole('link', { name: /Mamma Mia Pizza/ });
  await expect(card).toContainText('4,3');
  await expect(card).toContainText('(3 bedømmelser)');
});

test('US-19 the restaurant page shows the average of each rating and the latest comments', async ({ page }) => {
  const id = await restaurantId(page, 'Mamma Mia Pizza');
  await page.route(`**/api/restaurant/${id}/ratings`, (route) => route.fulfill({ json: { data: ratingOf(id) } }));

  await page.goto(`/restaurant/${id}`);

  const summary = page.getByRole('region', { name: 'Bedømmelser' });
  await expect(summary).toContainText('3 bedømmelser');
  await expect(summary).toContainText('Maden');
  await expect(summary).toContainText('4,7 af 5');
  await expect(summary).toContainText('Samlet oplevelse');
  await expect(summary).toContainText('4,3 af 5');
  await expect(summary).toContainText('Buddet');
  await expect(summary).toContainText('3,7 af 5');

  const reviews = page.getByRole('region', { name: 'Hvad siger kunderne' });
  await expect(reviews.getByRole('listitem')).toHaveCount(2);
  await expect(reviews.getByRole('listitem').first()).toContainText('Den bedste pizza i byen');
});
