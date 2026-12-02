import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AddressSearch from './AddressSearch';
import { searchAddresses } from '../utils/addresses';

vi.mock('../utils/addresses', () => ({
  MIN_QUERY_LENGTH: 3,
  searchAddresses: vi.fn()
}));

const street = {
  street: 'Bytoften',
  streetName: 'Bytoften',
  hasNumber: false,
  postalCode: '2650',
  city: 'Hvidovre',
  label: 'Bytoften, 2650 Hvidovre'
};

const house = {
  street: 'Bytoften 12',
  streetName: 'Bytoften',
  hasNumber: true,
  postalCode: '2650',
  city: 'Hvidovre',
  latitude: 55.64,
  longitude: 12.47,
  label: 'Bytoften 12, 2650 Hvidovre'
};

let container;
let root;

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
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

function Harness({ onSelect }) {
  const [text, setText] = useState('');
  return <AddressSearch id="address" label="Adresse" text={text} onTextChange={setText} onSelect={onSelect} />;
}

async function render() {
  const onSelect = vi.fn();
  await act(async () => root.render(<Harness onSelect={onSelect} />));
  return onSelect;
}

const input = () => container.querySelector('#address');
const option = (name) => [...container.querySelectorAll('[role="option"]')].find((o) => o.textContent === name);
const alert = () => container.querySelector('[role="alert"]');

async function type(value) {
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  await act(async () => {
    setValue.call(input(), value);
    input().dispatchEvent(new Event('input', { bubbles: true }));
  });
  await act(async () => vi.advanceTimersByTime(300));
}

async function click(element) {
  await act(async () => element.click());
}

describe('#228 address suggestions', () => {
  it('fills the field with a clicked address that has a street number and selects it', async () => {
    searchAddresses.mockResolvedValue([house]);
    const onSelect = await render();

    await type('Bytoften 12');
    await click(option(house.label));

    expect(input().value).toBe(house.label);
    expect(onSelect).toHaveBeenCalledWith(house);
    expect(container.querySelector('[role="listbox"]')).toBeNull();
    expect(alert()).toBeNull();
  });

  it('fills the field with a clicked street, but shows an error instead of selecting it when the number is missing', async () => {
    searchAddresses.mockResolvedValue([street]);
    const onSelect = await render();

    await type('Bytoften');
    await click(option(street.label));

    expect(input().value).toBe(street.label);
    expect(onSelect).not.toHaveBeenCalled();
    expect(alert().textContent).toBe('Adressen mangler et husnummer. Skriv husnummeret efter vejnavnet.');
    expect(input().getAttribute('aria-invalid')).toBe('true');
    expect(container.querySelector('[role="listbox"]')).toBeNull();
  });

  it('puts the cursor right after the street name so the number can be typed in place', async () => {
    searchAddresses.mockResolvedValue([street]);
    await render();

    await type('Bytoften');
    await click(option(street.label));

    expect(document.activeElement).toBe(input());
    expect(input().selectionStart).toBe('Bytoften'.length);
  });

  it('searches with the typed number and the chosen postcode, and clears the error', async () => {
    searchAddresses.mockResolvedValue([street]);
    const onSelect = await render();
    await type('Bytoften');
    await click(option(street.label));

    searchAddresses.mockResolvedValue([house]);
    await type('Bytoften 12, 2650 Hvidovre');

    expect(alert()).toBeNull();
    expect(searchAddresses).toHaveBeenLastCalledWith('Bytoften 12, 2650 Hvidovre', expect.anything());
    await click(option(house.label));
    expect(onSelect).toHaveBeenCalledWith(house);
  });
});
