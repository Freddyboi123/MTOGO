import { afterEach, describe, expect, it, vi } from 'vitest';
import { hasStreetNumber, searchAddresses, toSuggestion } from './addresses';

const feature = (properties) => ({
  type: 'Feature',
  geometry: { coordinates: [12.47, 55.64] },
  properties: { countrycode: 'DK', ...properties }
});

afterEach(() => vi.unstubAllGlobals());

describe('hasStreetNumber', () => {
  it.each(['Bytoften 1', 'Bytoften 12A', 'H.C. Andersens Boulevard 2'])('accepts %s', (street) => {
    expect(hasStreetNumber(street)).toBe(true);
  });

  it.each(['', 'Bytoften', 'Bytoften ', 'Testvej1', null, undefined])('rejects %s', (street) => {
    expect(hasStreetNumber(street)).toBe(false);
  });
});

describe('toSuggestion', () => {
  it('marks a house with a number', () => {
    const suggestion = toSuggestion(
      feature({ type: 'house', street: 'Bytoften', housenumber: '12', postcode: '2650', city: 'Hvidovre' })
    );

    expect(suggestion).toMatchObject({
      street: 'Bytoften 12',
      streetName: 'Bytoften',
      hasNumber: true,
      label: 'Bytoften 12, 2650 Hvidovre',
      latitude: 55.64,
      longitude: 12.47
    });
  });

  it('marks a street without a number', () => {
    const suggestion = toSuggestion(feature({ type: 'street', name: 'Bytoften', postcode: '5210', city: 'Odense' }));

    expect(suggestion).toMatchObject({ street: 'Bytoften', hasNumber: false, label: 'Bytoften, 5210 Odense' });
  });

  it('skips places outside Denmark and places without a postcode', () => {
    expect(toSuggestion(feature({ countrycode: 'SE', street: 'Norra Hamngatan', housenumber: '10', postcode: '41113', city: 'Göteborg' }))).toBeNull();
    expect(toSuggestion(feature({ type: 'other', name: 'Bytoften', city: 'Galten' }))).toBeNull();
  });
});

describe('searchAddresses', () => {
  it('removes duplicates of the same address', async () => {
    const segment = feature({ type: 'street', name: 'Bytoften', postcode: '2650', city: 'Hvidovre' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ features: [segment, segment] }) }));

    const results = await searchAddresses('Bytoften');

    expect(results.map((r) => r.label)).toEqual(['Bytoften, 2650 Hvidovre']);
  });

  it('throws when the address service fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));

    await expect(searchAddresses('Bytoften')).rejects.toThrow('500');
  });
});
