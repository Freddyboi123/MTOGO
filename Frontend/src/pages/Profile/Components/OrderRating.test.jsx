import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import OrderDetailsModal from './OrderDetailsModal';
import { FeatureFlagContext } from '../../../featureFlags/FeatureFlagContext';
import { rateOrder } from '../../../utils/api';

vi.mock('../../../utils/api', () => ({
  rateOrder: vi.fn()
}));

const delivered = {
  id: 'order-1',
  restaurantName: 'Test Pizza',
  status: 'DELIVERED',
  total: 100,
  createdAt: '2026-11-26T14:30:00',
  lines: [{ menuItemId: 'a', itemName: 'Margherita', unitPrice: 100, quantity: 1 }]
};

let container;
let root;

beforeEach(() => {
  vi.resetAllMocks();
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

async function render(order, { flags = { ratings: true }, onRated = vi.fn() } = {}) {
  await act(async () =>
    root.render(
      <FeatureFlagContext.Provider value={flags}>
        <OrderDetailsModal
          order={order}
          formatPrice={(price) => `${price} kr.`}
          statusText={(status) => status}
          onClose={() => {}}
          onRated={onRated}
        />
      </FeatureFlagContext.Provider>
    )
  );
  return onRated;
}

const star = (category, score) => container.querySelector(`button[aria-label="${category}: ${score} stjerner"]`);
const submit = () => [...container.querySelectorAll('button[type="submit"]')][0];

async function pick(category, score) {
  await act(async () => star(category, score).click());
}

describe('US-19 rating an order after delivery', () => {
  it('shows a form for food, overall experience and courier on a delivered order', async () => {
    await render(delivered);

    expect(container.textContent).toContain('Bedøm din ordre');
    for (const category of ['Maden', 'Samlet oplevelse', 'Buddet']) {
      for (const score of [1, 2, 3, 4, 5]) {
        expect(star(category, score)).not.toBeNull();
      }
    }
  });

  it.each(['RECEIVED', 'PREPARING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY', 'CANCELLED'])(
    'does not offer a rating while the order is %s',
    async (status) => {
      await render({ ...delivered, status });
      expect(container.querySelector('form')).toBeNull();
    }
  );

  it('does not offer a rating when the ratings flag is off', async () => {
    await render(delivered, { flags: { ratings: false } });
    expect(container.querySelector('form')).toBeNull();
  });

  it('only enables sending when all three categories are rated', async () => {
    await render(delivered);

    expect(submit().disabled).toBe(true);
    await pick('Maden', 5);
    await pick('Samlet oplevelse', 4);
    expect(submit().disabled).toBe(true);
    await pick('Buddet', 3);
    expect(submit().disabled).toBe(false);
  });

  it('sends the ratings and the comment and hands the saved rating back', async () => {
    const saved = { orderId: 'order-1', foodRating: 5, overallRating: 4, agentRating: 3, comment: 'Lækkert' };
    rateOrder.mockResolvedValue({ data: saved });
    const onRated = await render(delivered);

    await pick('Maden', 5);
    await pick('Samlet oplevelse', 4);
    await pick('Buddet', 3);
    const textarea = container.querySelector('textarea');
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(textarea, '  Lækkert  ');
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => submit().click());

    expect(rateOrder).toHaveBeenCalledTimes(1);
    expect(rateOrder).toHaveBeenCalledWith('order-1', {
      foodRating: 5, overallRating: 4, agentRating: 3, comment: 'Lækkert'
    });
    expect(onRated).toHaveBeenCalledWith(saved);
  });

  it('shows the backend message when the order has already been rated', async () => {
    rateOrder.mockRejectedValue(Object.assign(new Error('You have already rated this order'), { status: 409 }));
    const onRated = await render(delivered);

    await pick('Maden', 1);
    await pick('Samlet oplevelse', 1);
    await pick('Buddet', 1);
    await act(async () => submit().click());

    expect(container.querySelector('[role="alert"]').textContent).toBe('You have already rated this order');
    expect(onRated).not.toHaveBeenCalled();
  });

  it('shows the given rating instead of the form once the order is rated', async () => {
    await render({
      ...delivered,
      feedback: { orderId: 'order-1', foodRating: 4, overallRating: 5, agentRating: 2, comment: 'Kold pizza' }
    });

    expect(container.querySelector('form')).toBeNull();
    expect(container.textContent).toContain('Din bedømmelse');
    expect(container.textContent).toContain('4 af 5');
    expect(container.textContent).toContain('5 af 5');
    expect(container.textContent).toContain('2 af 5');
    expect(container.textContent).toContain('Kold pizza');
  });
});

describe('#232 the rating comment is text, not code', () => {
  const comments = [
    '<script>window.__ratingXss = true</script>',
    '<img src="x" onerror="window.__ratingXss = true">',
    '<b>bold</b><a href="javascript:alert(1)">link</a>',
    "'); DROP TABLE feedback; --"
  ];

  it.each(comments)('shows %s as plain text', async (comment) => {
    await render({
      ...delivered,
      feedback: { orderId: 'order-1', foodRating: 4, overallRating: 4, agentRating: 4, comment }
    });

    const section = container.querySelector('section');
    expect(section.textContent).toContain(comment);
    expect(section.querySelector('script, img, b, a')).toBeNull();
    expect(window.__ratingXss).toBeUndefined();
  });

  it('sends a comment with HTML and SQL exactly as typed', async () => {
    const comment = "<script>alert('x')</script>' OR '1'='1";
    rateOrder.mockResolvedValue({ data: { orderId: 'order-1', foodRating: 5, overallRating: 5, agentRating: 5, comment } });
    await render(delivered);

    await pick('Maden', 5);
    await pick('Samlet oplevelse', 5);
    await pick('Buddet', 5);
    const textarea = container.querySelector('textarea');
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(textarea, comment);
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => submit().click());

    expect(rateOrder).toHaveBeenCalledWith('order-1', {
      foodRating: 5, overallRating: 5, agentRating: 5, comment
    });
  });
});
