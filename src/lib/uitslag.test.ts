import { expect, it } from 'vitest';
import type { Plaats } from '../data/types';
import { allesOp, isBezig, maakLocatie, type Uitslag } from './uitslag';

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
  expect(l.onderzoek.uitgezochtOp).toBe('24 december');
});

it('telt vluchten ter plaatse mee voor iedereen', () => {
  const l = maakLocatie(PLAATS, { ...UITSLAG, bereik: 'land', binnenlandsPerPersoon: 250 });
  expect(l.totaal - maakLocatie(PLAATS, UITSLAG).totaal).toBe(4 * 250);
  expect(l.vlucht).toBe(1000);
});

it('rekent met het niveau dat het gezin koos', () => {
  const post = (...bedragen: number[]) => {
    const [gemiddeld, eenvoudig, luxe] = bedragen.map((bedrag) => ({ bedrag, aanname: '' }));
    return { niveaus: { gemiddeld, ...(eenvoudig && { eenvoudig, luxe }) }, bronnen: [] };
  };
  const u: Uitslag = {
    ...UITSLAG,
    kosten: { vlucht: post(900, 700, 2000), binnenlands: post(0), overnachten: post(120, 70, 260), vervoer: post(50, 20, 90), eten: post(80, 50, 150) },
  };
  const gemiddeld = 4 * 900 + 20 * 120 + 21 * 50 + 21 * 80;
  expect(maakLocatie(PLAATS, u).totaal).toBe(gemiddeld);
  expect(maakLocatie(PLAATS, u).onderzoek.kosten).toHaveLength(4);
  const l = maakLocatie(PLAATS, u, { overnachten: 'luxe', vlucht: 'eenvoudig', binnenlands: 'luxe' });
  expect(l.totaal).toBe(gemiddeld + 20 * 140 - 4 * 200);
  expect(l.vlucht).toBe(700);
  expect(maakLocatie(PLAATS, u, allesOp('eenvoudig')).totaal).toBe(4 * 700 + 20 * 70 + 21 * 20 + 21 * 50);
  // Bij een oude uitslag valt er niets te kiezen.
  expect(maakLocatie(PLAATS, UITSLAG, { overnachten: 'luxe' })).toEqual(maakLocatie(PLAATS, UITSLAG));
});

it('telt alleen gekozen activiteiten met een prijs mee', () => {
  const u = { ...UITSLAG, activiteiten: UITSLAG.activiteiten.map((a, i) => ({ ...a, prijs: i ? i * 10 : undefined })) };
  const geen = maakLocatie(PLAATS, u);
  expect(geen.totaal).toBe(maakLocatie(PLAATS, UITSLAG).totaal);
  const l = maakLocatie(PLAATS, u, {}, ['Activiteit 0', 'Activiteit 2', 'Activiteit 3', 'Bestaat niet meer']);
  expect(l.totaal - geen.totaal).toBe(4 * 50);
  expect(l.onderzoek.kosten.at(-1)).toMatchObject({ post: 'activiteiten', bedrag: 50, aantal: 4 });
  expect(maakLocatie(PLAATS, UITSLAG, {}, ['Activiteit 2']).onderzoek.kosten).toHaveLength(4);
});

it('geeft het op als Claude te lang niets laat horen', () => {
  const stand = { stand: 'bezig', sinds: '2026-12-24T12:00:00Z', bereik: 'stad' } as const;
  expect(isBezig(stand, Date.parse('2026-12-24T12:10:00Z'))).toBe(true);
  expect(isBezig(stand, Date.parse('2026-12-24T12:17:00Z'))).toBe(false);
  expect(isBezig({ stand: 'mislukt', reden: '' })).toBe(false);
  expect(isBezig(undefined)).toBe(false);
});
