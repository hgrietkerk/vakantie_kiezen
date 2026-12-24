import { describe, expect, it } from 'vitest';
import { LOCATIES, ROUTES } from '../data/voorbeeld';
import { LEEG, leesWijziging, LOCATIE_IDS, pasToe, ROUTE_IDS, STANDAARD_REIS as REIS } from './opslag';

const PLAATS = { id: 'r41977', naam: 'Toscane', land: 'Italië', lat: 43.4, lon: 11.1, door: 'B' } as const;

it('kent dezelfde locaties en routes als de voorbeeldgegevens', () => {
  expect(LOCATIE_IDS).toEqual(LOCATIES.map((l) => l.id));
  expect(ROUTE_IDS).toEqual(ROUTES.map((r) => r.id));
});

describe('leesWijziging', () => {
  it.each([
    { soort: 'reis', reis: REIS },
    { soort: 'plaats', plaats: PLAATS },
    { soort: 'plaatsWeg', id: 'r41977' },
    { soort: 'uitzoeken', id: 'r41977' },
    { soort: 'stem', locatie: 'r41977', lid: 'A', voor: true },
    { soort: 'naam', lid: 'A', naam: 'Test' },
    { soort: 'stem', locatie: 'vn', lid: 'A', voor: true },
    ...ROUTES.map((r) => ({ soort: 'route', route: r.id, stops: r.stops, door: 'C' })),
  ])('laat een geldige $soort door', (w) => expect(leesWijziging(w)).toEqual(w));

  it.each([
    null,
    'stem',
    { soort: 'wis' },
    { soort: 'plaats', plaats: { ...PLAATS, id: 'sl' } },
    { soort: 'plaats', plaats: { ...PLAATS, lat: 91 } },
    { soort: 'plaatsWeg', id: 'vn' },
    { soort: 'uitzoeken', id: 'vn' },
    { soort: 'stem', locatie: '../reis', lid: 'A', voor: true },
    { soort: 'stem', locatie: 'vn', lid: 'E', voor: true },
    { soort: 'naam', lid: 'A', naam: 'x'.repeat(31) },
    { soort: 'reis', reis: { ...REIS, vertrek: '2027-99-99' } },
    { soort: 'reis', reis: { ...REIS, dagen: 2.5 } },
    { soort: 'route', route: 'cr', stops: [], door: 'A' },
    { soort: 'route', route: 'cr', stops: [{ ...ROUTES[0].stops[0], nachten: 0 }], door: 'A' },
  ])('weigert %j', (w) => expect(leesWijziging(w)).toBeNull());

  it('laat onbekende velden weg', () => {
    expect(leesWijziging({ soort: 'naam', lid: 'A', naam: ' Test ', extra: 1 })).toEqual({
      soort: 'naam', lid: 'A', naam: 'Test',
    });
  });
});

it('telt een stem één keer en haalt hem weer weg', () => {
  const voor = { soort: 'stem', locatie: 'vn', lid: 'A', voor: true } as const;
  const twee = pasToe(pasToe(LEEG, voor), voor);
  expect(twee.stemmen.vn).toEqual(['A']);
  expect(pasToe(twee, { ...voor, voor: false }).stemmen.vn).toEqual([]);
});

it('haalt een plaats weg met de stemmen erop', () => {
  const met = pasToe(pasToe(LEEG, { soort: 'plaats', plaats: PLAATS }), { soort: 'stem', locatie: 'r41977', lid: 'A', voor: true });
  expect(met.plaatsen.r41977).toEqual(PLAATS);
  expect(pasToe(met, { soort: 'plaatsWeg', id: 'r41977' })).toEqual(LEEG);
});
