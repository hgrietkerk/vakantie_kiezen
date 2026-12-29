import { expect, it } from 'vitest';
import type { Plaats, Reis, Stop } from '../../src/data/types';
import { volgRoute, vraag } from './claude.mts';

const plaats: Plaats = { id: 'r1', naam: 'Turkije', land: '', lat: 39, lon: 35, door: 'A' };
const reis: Reis = { vertrek: '2027-07-10', speling: 2, dagen: 8, personen: 4 };
const wereld = { gebied: 'wereld', samenstelling: '' } as const;
const stop = (naam: string, nachten: number, vervoer: Stop['vervoer']): Stop => ({ naam, wat: '', nachten, aanZee: false, lat: 1, lon: 2, vervoer });
const eigen = [stop('Istanboel', 3, 'vliegtuig'), stop('Göreme', 2, 'bus')];

it('vraagt om de ingestelde route met de wens en de gekozen activiteiten', () => {
  const v = vraag(plaats, reis, { bereik: 'land', wens: 'ook naar\n"Bursa"' }, wereld, { route: eigen, activiteiten: ['Ballonvaart'] });
  expect(v).toContain('2. "Göreme" (1.00, 2.00), 2 nachten, erheen met: bus');
  expect(v).toContain('Samen moeten het 7 nachten zijn');
  expect(v).toContain('toevoegen: "ook naar Bursa"');
  expect(v).toContain('koos deze activiteiten: "Ballonvaart"');
  expect(v).not.toContain('Kies een route');
});

it('vraagt zonder ingestelde route om een nieuwe', () => {
  const v = vraag(plaats, reis, { bereik: 'land', langs: 'Bursa' }, wereld);
  expect(v).toContain('Kies een route');
  expect(v).toContain('langs deze plekken: "Bursa"');
});

it('houdt zonder wens plaatsen en vervoer vast', () => {
  const zelfde = volgRoute([stop('Istanboel', 4, 'auto'), stop('Göreme', 3, 'auto')], eigen, reis, '');
  expect(zelfde.map((s) => [s.naam, s.nachten, s.vervoer])).toEqual([['Istanboel', 4, 'vliegtuig'], ['Göreme', 3, 'bus']]);
  const anders = volgRoute([stop('Ankara', 7, 'auto')], eigen, reis, '');
  expect(anders.map((s) => s.naam)).toEqual(['Istanboel', 'Göreme']);
  expect(anders.reduce((som, s) => som + s.nachten, 0)).toBe(7);
});

it('laat met een wens de route veranderen', () => {
  const uit = volgRoute([stop('Istanboel', 3, 'vliegtuig'), stop('Bursa', 2, 'bus'), stop('Göreme', 2, 'bus')], eigen, reis, 'ook Bursa');
  expect(uit.map((s) => s.naam)).toEqual(['Istanboel', 'Bursa', 'Göreme']);
});

it('blijft binnen het gebied en houdt rekening met wie er meegaan', () => {
  const v = vraag(plaats, reis, { bereik: 'land' }, { gebied: ['nl', 'be', 'fr-noord'], samenstelling: 'kinderen van 4\nen "7"' });
  expect(v).toContain('binnen dit gebied: Nederland, België en Noord-Frankrijk');
  expect(v).toContain('eigen auto');
  expect(v).toContain('eigen woorden: "kinderen van 4 en 7"');
  expect(vraag(plaats, reis, { bereik: 'land' }, wereld)).not.toMatch(/gebied|eigen auto|meegaan/);
});

it('begrenst het rijden per dag, ook van en naar huis', () => {
  expect(vraag(plaats, reis, { bereik: 'land' }, wereld)).toContain('hooguit 6 uur op een dag');
  expect(vraag(plaats, reis, { bereik: 'land' }, wereld)).not.toContain('van en naar huis');
  const v = vraag(plaats, { ...reis, rijuren: 4 }, { bereik: 'land', wens: '' }, { gebied: 'europa', samenstelling: '' }, { route: eigen, activiteiten: [] });
  expect(v).toContain('langer is dan 4 uur');
  expect(v).toContain('op de heenweg en de terugweg');
});

it('laat zonder wens alleen overnachtingen toe waar een autorit te lang is', () => {
  const op = (naam: string, lat: number, lon: number, vervoer: Stop['vervoer'] = 'auto') => ({ ...stop(naam, 1, vervoer), lat, lon });
  const route = [op('Hamburg', 53.55, 9.99), op('Stockholm', 59.33, 18.07)];
  const kopenhagen = op('Kopenhagen', 55.68, 12.57);
  const lang = { ...reis, dagen: 6 };
  const namen = (g: Stop[], r = route) => volgRoute(g, r, lang, '').map((s) => s.naam);
  expect(namen([route[0], kopenhagen, route[1], kopenhagen])).toEqual(['Hamburg', 'Kopenhagen', 'Stockholm', 'Kopenhagen']);
  // Voor Hamburg is geen tussenstop nodig, en met de trein ook niet.
  expect(namen([kopenhagen, ...route])).toEqual(['Hamburg', 'Stockholm']);
  const trein = [route[0], { ...route[1], vervoer: 'trein' as const }];
  expect(namen([trein[0], kopenhagen, trein[1]], trein)).toEqual(['Hamburg', 'Stockholm']);
});
