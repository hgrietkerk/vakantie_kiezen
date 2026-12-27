import { describe, expect, it } from 'vitest';
import { LEEG, leesWijziging, pasToe, STANDAARD_REIS as REIS } from './opslag';

const PLAATS = { id: 'r41977', naam: 'Toscane', land: 'Italië', lat: 43.4, lon: 11.1, door: 'B' } as const;

const STOP = { naam: 'Siena', wat: 'Stad bekijken', nachten: 2, aanZee: false, lat: 43.3, lon: 11.3, vervoer: 'trein' };

describe('leesWijziging', () => {
  it.each([
    { soort: 'reis', reis: REIS },
    { soort: 'plaats', plaats: PLAATS },
    { soort: 'plaatsWeg', ids: ['r41977', 'n1'] },
    { soort: 'uitzoeken', id: 'r41977', bereik: 'regio' },
    { soort: 'uitzoeken', id: 'r41977', bereik: 'land', langs: 'Iguazú, de pampa' },
    { soort: 'uitzoeken', id: 'r41977', bereik: 'land', wens: '' },
    { soort: 'stem', locatie: 'r41977', lid: 'A', voor: true },
    { soort: 'niveau', id: 'r41977', post: 'overnachten', niveau: 'luxe' },
    { soort: 'activiteit', id: 'r41977', naam: 'Fietsen door La Boca', kies: true },
    { soort: 'vergelijk', niveau: 'eenvoudig' },
    { soort: 'vergelijk', niveau: null },
    { soort: 'naam', lid: 'A', naam: 'Test' },
    { soort: 'route', route: 'r41977', stops: [STOP], door: 'C' },
    { soort: 'routeWeg', route: 'r41977' },
    { soort: 'betaalwijze', betaalwijze: 'eigen' },
  ])('laat een geldige $soort door', (w) => expect(leesWijziging(w)).toEqual(w));

  it.each([
    null,
    'stem',
    { soort: 'wis' },
    { soort: 'vergelijk', niveau: 'duur' },
    { soort: 'vergelijk' },
    { soort: 'activiteit', id: 'r41977', naam: '', kies: true },
    { soort: 'betaalwijze', betaalwijze: 'gratis' },
    { soort: 'plaats', plaats: { ...PLAATS, id: 'sl' } },
    { soort: 'plaats', plaats: { ...PLAATS, lat: 91 } },
    { soort: 'plaatsWeg', ids: ['r41977', '../reis'] },
    { soort: 'plaatsWeg', ids: [] },
    { soort: 'uitzoeken', id: 'vn', bereik: 'stad' },
    { soort: 'uitzoeken', id: 'r41977', bereik: 'wereld' },
    { soort: 'uitzoeken', id: 'r41977', bereik: 'land', langs: 'x'.repeat(301) },
    { soort: 'uitzoeken', id: 'r41977', bereik: 'land', wens: 5 },
    { soort: 'niveau', id: 'r41977', post: 'hotel', niveau: 'luxe' },
    { soort: 'niveau', id: 'r41977', post: 'eten', niveau: 'duur' },
    { soort: 'stem', locatie: '../reis', lid: 'A', voor: true },
    { soort: 'stem', locatie: 'r41977', lid: 'E', voor: true },
    // Van de voorbeelden die er vroeger in zaten; staat nog in de opslag.
    { soort: 'stem', locatie: 'vn', lid: 'A', voor: true },
    { soort: 'route', route: 'cr', stops: [STOP], door: 'A' },
    { soort: 'naam', lid: 'A', naam: 'x'.repeat(31) },
    { soort: 'reis', reis: { ...REIS, vertrek: '2027-99-99' } },
    { soort: 'reis', reis: { ...REIS, dagen: 2.5 } },
    { soort: 'route', route: 'r41977', stops: [], door: 'A' },
    { soort: 'route', route: 'r41977', stops: [{ ...STOP, nachten: 0 }], door: 'A' },
    { soort: 'route', route: 'r41977', stops: [{ ...STOP, vervoer: 'raket' }], door: 'A' },
    { soort: 'route', route: 'r41977', stops: [{ ...STOP, lat: undefined }], door: 'A' },
    { soort: 'routeWeg', route: '../reis' },
  ])('weigert %j', (w) => expect(leesWijziging(w)).toBeNull());

  it('laat onbekende velden weg', () => {
    expect(leesWijziging({ soort: 'naam', lid: 'A', naam: ' Test ', extra: 1 })).toEqual({
      soort: 'naam', lid: 'A', naam: 'Test',
    });
  });
});

it('telt een stem één keer en haalt hem weer weg', () => {
  const voor = { soort: 'stem', locatie: 'r41977', lid: 'A', voor: true } as const;
  const twee = pasToe(pasToe(LEEG, voor), voor);
  expect(twee.stemmen.r41977).toEqual(['A']);
  expect(pasToe(twee, { ...voor, voor: false }).stemmen.r41977).toEqual([]);
});

it('haalt een plaats weg met de stemmen en keuzes erbij', () => {
  const met = pasToe(pasToe(LEEG, { soort: 'plaats', plaats: PLAATS }), { soort: 'stem', locatie: 'r41977', lid: 'A', voor: true });
  expect(met.plaatsen.r41977).toEqual(PLAATS);
  const doen = pasToe(met, { soort: 'activiteit', id: 'r41977', naam: 'Raften', kies: true });
  expect(doen.activiteiten.r41977).toEqual(['Raften']);
  expect(pasToe(doen, { soort: 'activiteit', id: 'r41977', naam: 'Raften', kies: false }).activiteiten.r41977).toEqual([]);
  expect(pasToe(doen, { soort: 'plaatsWeg', ids: ['r41977'] })).toEqual(LEEG);
  const luxe = pasToe(met, { soort: 'niveau', id: 'r41977', post: 'eten', niveau: 'luxe' });
  expect(luxe.niveaus.r41977).toEqual({ eten: 'luxe' });
  expect(pasToe(luxe, { soort: 'plaatsWeg', ids: ['r41977'] })).toEqual(LEEG);
  const twee = pasToe(luxe, { soort: 'plaats', plaats: { ...PLAATS, id: 'n1' } });
  expect(Object.keys(pasToe(twee, { soort: 'plaatsWeg', ids: ['r41977'] }).plaatsen)).toEqual(['n1']);
});

it('rekent alles op één niveau door zonder de keuzes per plaats te wissen', () => {
  const luxe = pasToe(LEEG, { soort: 'niveau', id: 'r41977', post: 'eten', niveau: 'luxe' });
  const goedkoop = pasToe(luxe, { soort: 'vergelijk', niveau: 'eenvoudig' });
  expect(goedkoop).toEqual({ ...luxe, vergelijk: 'eenvoudig' });
  expect(pasToe(goedkoop, { soort: 'vergelijk', niveau: null })).toEqual(luxe);
});
