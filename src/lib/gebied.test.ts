import { expect, it } from 'vitest';
import { gebiedTekst, inGebied, isGebied, kaderVan, landcodes, type Gebied } from './gebied';

const DICHTBIJ: Gebied = ['nl', 'be', 'de', 'fr-noord'];
const RIJSEL = { landcode: 'fr', lat: 50.6, lon: 3.1 };
const NICE = { landcode: 'fr', lat: 43.7, lon: 7.3 };

it('houdt een vakantie binnen het gebied', () => {
  expect(inGebied(DICHTBIJ, RIJSEL)).toBe(true);
  expect(inGebied(DICHTBIJ, NICE)).toBe(false);
  expect(inGebied(['fr'], NICE)).toBe(true);
  expect(inGebied('europa', NICE)).toBe(true);
  expect(inGebied('europa', { landcode: 'jp', lat: 35.7, lon: 139.7 })).toBe(false);
  // Curaçao en Guadeloupe hebben soms de landcode van het moederland.
  expect(inGebied(['nl'], { landcode: 'nl', lat: 12.2, lon: -69 })).toBe(false);
  expect(inGebied('wereld', { landcode: '', lat: 12.2, lon: -69 })).toBe(true);
});

it('beschrijft het gebied', () => {
  expect(gebiedTekst(DICHTBIJ)).toBe('Nederland, België, Duitsland en Noord-Frankrijk');
  expect(gebiedTekst(['nl'])).toBe('Nederland');
  expect(landcodes(['fr', 'fr-noord', 'nl'])).toBe('fr,nl');
  expect(landcodes('wereld')).toBe('');
  expect(kaderVan(['nl'])).toEqual([3.3, 50.7, 7.3, 53.6]);
  // Bij meer landen gaat er boven en onder een randje af.
  const [west, zuid, oost, noord] = kaderVan(['nl', 'be'])!;
  expect([west, oost]).toEqual([2.5, 7.3]);
  expect(zuid).toBeCloseTo(49.74);
  expect(noord).toBeCloseTo(53.26);
  expect(kaderVan('wereld')).toBeNull();
});

it('controleert een gebied van buiten', () => {
  expect([['nl'], 'europa', 'wereld'].every(isGebied)).toBe(true);
  expect([[], ['nl', 'nl'], ['xx'], ['toString'], 'mars', null].some(isGebied)).toBe(false);
});
