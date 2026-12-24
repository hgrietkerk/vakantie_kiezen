import { expect, it } from 'vitest';
import type { Plaats } from '../data/types';
import { isBezig, maakLocatie, type Uitslag } from './uitslag';

const PLAATS: Plaats = { id: 'r1', naam: 'Buenos Aires', land: 'Argentinië', lat: -34.6, lon: -58.4, door: 'A' };
const UITSLAG: Uitslag = {
  op: '2026-12-24T12:00:00Z',
  reis: { vertrek: '2027-07-10', speling: 2, dagen: 21, personen: 4 },
  soort: 'Stedentrip',
  activiteiten: Array.from({ length: 7 }, (_, i) => ({ naam: `Activiteit ${i}`, type: 'Avontuur', tekst: '' })),
  periode: '', vluchtPerPersoon: 1000, overnachtenPerNacht: 100, vervoerPerDag: 10, etenPerDag: 80,
  toelichting: '', traject: '', overstap: '', bestemming: '', bronnen: [],
};

it('telt de kosten op voor het hele gezelschap', () => {
  const l = maakLocatie(PLAATS, UITSLAG);
  expect(l.vlucht).toBe(1000);
  expect(l.totaal).toBe(4 * 1000 + 20 * 100 + 21 * 10 + 21 * 80);
  expect(l.onderzoek.activiteiten.filter((a) => a.kort)).toHaveLength(5);
  expect(l.onderzoek.uitgezochtOp).toBe('24 december');
});

it('telt vluchten ter plaatse mee voor iedereen', () => {
  const l = maakLocatie(PLAATS, { ...UITSLAG, bereik: 'land', binnenlandsPerPersoon: 250 });
  expect(l.totaal - maakLocatie(PLAATS, UITSLAG).totaal).toBe(4 * 250);
  expect(l.vlucht).toBe(1000);
});

it('geeft het op als Claude te lang niets laat horen', () => {
  const stand = { stand: 'bezig', sinds: '2026-12-24T12:00:00Z', bereik: 'stad' } as const;
  expect(isBezig(stand, Date.parse('2026-12-24T12:10:00Z'))).toBe(true);
  expect(isBezig(stand, Date.parse('2026-12-24T12:17:00Z'))).toBe(false);
  expect(isBezig({ stand: 'mislukt', reden: '' })).toBe(false);
  expect(isBezig(undefined)).toBe(false);
});
