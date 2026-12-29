import { expect, it } from 'vitest';
import type { Stop } from '../data/types';
import { leesReis, leesStop } from './opslag';
import { alleRitten, dagenVoor, ritNaar, ritNaarHuis, ritTekst, schatRit, THUIS } from './rit';

const op = (naam: string, lat: number, lon: number, vervoer: Stop['vervoer'] = 'auto'): Stop => ({ naam, wat: '', nachten: 1, aanZee: false, lat, lon, vervoer });
const hamburg = op('Hamburg', 53.55, 9.99);
const noordkaap = op('Noordkaap', 71.17, 25.78);

it('schat de rijtijd ruwweg goed', () => {
  // In het echt ongeveer 465 km in 5 uur, en 300 km in 4,5 uur.
  const h = schatRit(THUIS, hamburg);
  expect(h.km).toBeGreaterThan(400);
  expect(h.km).toBeLessThan(520);
  expect(h.uren).toBeGreaterThanOrEqual(4.5);
  expect(h.uren).toBeLessThanOrEqual(6);
  const a = schatRit(op('Tromsø', 69.65, 18.96), op('Alta', 69.97, 23.27));
  expect(a.uren).toBeGreaterThanOrEqual(3);
  expect(a.uren).toBeLessThanOrEqual(5);
});

it('ziet dat de Noordkaap niet in één dag terug naar huis kan', () => {
  const terug = ritNaarHuis([hamburg, noordkaap])!;
  expect(dagenVoor(terug, 6)).toBeGreaterThan(5);
  expect(alleRitten([hamburg, noordkaap]).filter((r) => r.uren > 6)).toHaveLength(2);
});

it('telt alleen autoritten, en de rit naar huis alleen met de eigen auto', () => {
  const vlieg = [op('Tromsø', 69.65, 18.96, 'vliegtuig'), op('Alta', 69.97, 23.27)];
  expect(alleRitten(vlieg).map((r) => r.van)).toEqual(['Tromsø']);
  expect(ritNaar({ ...hamburg, vervoer: 'trein' }, undefined)).toBeNull();
});

it('gebruikt de gevonden rit tot de volgorde verandert', () => {
  const rit = { van: 'Bremen', km: 127, uren: 1.4 };
  const stop = { ...hamburg, rit };
  expect(ritNaar(stop, op('Bremen', 53.08, 8.8))).toBe(rit);
  expect(ritNaar(stop, undefined)?.van).toBe('Amsterdam');
  expect(ritTekst(rit)).toBe('ongeveer 127 km, 1,4 uur rijden');
});

it('controleert ritten en het maximum', () => {
  const rit = { van: 'Bremen', km: 127, uren: 1.4 };
  expect(leesStop({ ...hamburg, rit })).toEqual({ ...hamburg, rit });
  expect(leesStop({ ...hamburg, rit: { ...rit, km: 0 } })).toEqual(hamburg);
  const reis = { vertrek: '2027-07-10', speling: 2, dagen: 21, personen: 4 };
  expect(leesReis(reis)).toEqual(reis);
  expect(leesReis({ ...reis, rijuren: 5 })).toEqual({ ...reis, rijuren: 5 });
  expect(leesReis({ ...reis, rijuren: 20 })).toBeNull();
});
