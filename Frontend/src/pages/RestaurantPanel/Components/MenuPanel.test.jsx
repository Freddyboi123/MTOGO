import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import MenuPanel from './MenuPanel';
import { deleteMenuItem } from '../../../utils/api';

vi.mock('../../../utils/api', () => ({
  addMenuCategory: vi.fn(),
  addMenuItem: vi.fn(),
  updateMenuItem: vi.fn(),
  deleteMenuItem: vi.fn()
}));

const categories = [
  {
    id: 'cat-1',
    name: 'Pizza',
    sortOrder: 1,
    items: [
      { id: 'item-1', name: 'Margherita', price: 89, available: true },
      { id: 'item-2', name: 'Pepperoni', price: 99, available: true }
    ]
  }
];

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

async function render(onMenuChanged = vi.fn()) {
  await act(async () =>
    root.render(<MenuPanel restaurantId="r-1" categories={categories} onMenuChanged={onMenuChanged} />)
  );
  return onMenuChanged;
}

const button = (name, scope = document.body) =>
  [...scope.querySelectorAll('button')].find((b) => b.textContent === name);
const row = (itemName) => [...container.querySelectorAll('tr')].find((tr) => tr.textContent.includes(itemName));
const dialog = () => document.querySelector('[role="dialog"]');

async function click(element) {
  await act(async () => element.click());
}

describe('deleting a menu item', () => {
  it('shows a delete button on every item', async () => {
    await render();

    expect(button('Slet', row('Margherita'))).toBeDefined();
    expect(button('Slet', row('Pepperoni'))).toBeDefined();
  });

  it('asks for confirmation and tells that old orders are kept', async () => {
    await render();

    await click(button('Slet', row('Margherita')));

    expect(dialog().textContent).toContain('Slet Margherita?');
    expect(dialog().textContent).toContain('Tidligere ordrer med varen bliver ikke ændret.');
    expect(deleteMenuItem).not.toHaveBeenCalled();
  });

  it('does not delete when the owner cancels', async () => {
    await render();

    await click(button('Slet', row('Margherita')));
    await click(button('Annuller', dialog()));

    expect(dialog()).toBeNull();
    expect(deleteMenuItem).not.toHaveBeenCalled();
  });

  it('deletes the item, reloads the menu and shows a message when confirmed', async () => {
    deleteMenuItem.mockResolvedValue({});
    const onMenuChanged = await render();

    await click(button('Slet', row('Pepperoni')));
    await click(button('Slet vare', dialog()));

    expect(deleteMenuItem).toHaveBeenCalledWith('item-2');
    expect(onMenuChanged).toHaveBeenCalled();
    expect(dialog()).toBeNull();
    expect(container.textContent).toContain('Pepperoni er slettet');
  });

  it('shows the error from the server when the delete fails', async () => {
    deleteMenuItem.mockRejectedValue(new Error('Only the owner of the restaurant can change its menu'));
    const onMenuChanged = await render();

    await click(button('Slet', row('Margherita')));
    await click(button('Slet vare', dialog()));

    expect(onMenuChanged).not.toHaveBeenCalled();
    expect(container.textContent).toContain('Only the owner of the restaurant can change its menu');
    expect(container.textContent).not.toContain('er slettet');
  });
});
