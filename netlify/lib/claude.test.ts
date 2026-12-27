import { expect, it } from 'vitest';
import type { Plaats, Reis, Stop } from '../../src/data/types';
import { volgRoute, vraag } from './claude.mts';

const plaats: Plaats = { id: 'r1', naam: 'Turkije', land: '', lat: 39, lon: 35, door: 'A' };
const reis: Reis = { vertrek: '2027-07-10', speling: 2, dagen: 8, personen: 4 };
const stop = (naam: string, nachten: number, vervoer: Stop['vervoer']): Stop => ({ naam, wat: '', nachten, aanZee: false, lat: 1, lon: 2, vervoer });
const eigen = [stop('Istanboel', 3, 'vliegtuig'), stop('Göreme', 2, 'bus')];

it('vraagt om de ingestelde route met de wens en de gekozen activiteiten', () => {
  const v = vraag(plaats, reis, { bereik: 'land', wens: 'ook naar\n"Bursa"' }, { route: eigen, activiteiten: ['Ballonvaart'] });
  expect(v).toContain('2. "Göreme" (1.00, 2.00), 2 nachten, erheen met: bus');
  expect(v).toContain('Samen moeten het 7 nachten zijn');
  expect(v).toContain('toevoegen: "ook naar Bursa"');
  expect(v).toContain('koos deze activiteiten: "Ballonvaart"');
  expect(v).not.toContain('Kies een route');
});

it('vraagt zonder ingestelde route om een nieuwe', () => {
  const v = vraag(plaats, reis, { bereik: 'land', langs: 'Bursa' });
  expect(v).toContain('Kies een route');
  expect(v).toContain('langs deze plekken: "Bursa"');
});

it('houdt zonder wens plaatsen en vervoer vast', () => {
  const zelfde = volgRoute([stop('Istanboel', 4, 'auto'), stop('Göreme', 3, 'auto')], eigen, 8, '');
  expect(zelfde.map((s) => [s.naam, s.nachten, s.vervoer])).toEqual([['Istanboel', 4, 'vliegtuig'], ['Göreme', 3, 'bus']]);
  const anders = volgRoute([stop('Ankara', 7, 'auto')], eigen, 8, '');
  expect(anders.map((s) => s.naam)).toEqual(['Istanboel', 'Göreme']);
  expect(anders.reduce((som, s) => som + s.nachten, 0)).toBe(7);
});

it('laat met een wens de route veranderen', () => {
  const uit = volgRoute([stop('Istanboel', 3, 'vliegtuig'), stop('Bursa', 2, 'bus'), stop('Göreme', 2, 'bus')], eigen, 8, 'ook Bursa');
  expect(uit.map((s) => s.naam)).toEqual(['Istanboel', 'Bursa', 'Göreme']);
});
